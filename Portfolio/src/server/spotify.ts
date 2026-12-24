// GET /api/spotify/top: Rakshaa's ten most-played Spotify tracks and albums, for the music window.
// Runs server-side only (the Vite dev server locally, a Cloudflare Pages Function in
// production) because it needs the app's client secret and a refresh token for Rakshaa's
// account. Get the refresh token once with `node scripts/spotify-auth.mjs`.

export type SpotifyEnv = {
  SPOTIFY_CLIENT_ID?: string;
  SPOTIFY_CLIENT_SECRET?: string;
  SPOTIFY_REFRESH_TOKEN?: string;
};

export type TopTrack = {
  id: string;
  title: string;
  artist: string;
  album: string;
  year: number;
  cover: string;
  url: string;
  /** Length in seconds; songs only. */
  duration?: number;
};

const TOKEN_URL = "https://accounts.spotify.com/api/token";
// Spotify offers three windows only: short_term (about four weeks), medium_term (about six months)
// and long_term (about a year). Songs use the shortest; albums use the six-month one, ranked from
// fifty tracks (the maximum) so there is enough to go on.
const TOP = "https://api.spotify.com/v1/me/top/tracks";
const SONGS_URL = `${TOP}?time_range=short_term&limit=10`;
const ALBUMS_URL = `${TOP}?time_range=medium_term&limit=50`;
const LIST_SIZE = 10;
const CACHE_SECONDS = 3600;

// The list changes slowly, so one upstream call an hour per server instance is plenty.
let cached: { at: number; tracks: TopTrack[]; albums: TopTrack[] } | null = null;

const year = (date: unknown) => Number(String(date ?? "").slice(0, 4)) || 0;
// Images come largest first; the middle one (300px) is enough for the player's cover.
const cover = (album: any): string => (album?.images?.[1] ?? album?.images?.[0])?.url ?? "";
const names = (artists: any[] | undefined) => (artists ?? []).map((a) => a.name).join(", ");

/**
 * Spotify has no "top albums" endpoint, so rank the albums behind the top tracks: each track
 * gives its album points by position (first place the most), and singles are left out.
 */
function topAlbums(items: any[]): TopTrack[] {
  const byId = new Map<string, { score: number; album: any }>();
  items.forEach((t, i) => {
    const album = t.album;
    if (!album?.id || album.album_type === "single") return;
    const entry = byId.get(album.id) ?? { score: 0, album };
    entry.score += items.length - i;
    byId.set(album.id, entry);
  });
  return [...byId.values()]
    .sort((a, b) => b.score - a.score)
    .slice(0, LIST_SIZE)
    .map(({ album }) => ({
      id: album.id,
      title: album.name,
      artist: names(album.artists),
      album: album.name,
      year: year(album.release_date),
      cover: cover(album),
      url: album.external_urls?.spotify ?? "",
    }));
}

const json = (status: number, body: unknown, cache = false) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": cache ? `public, max-age=${CACHE_SECONDS}` : "no-store",
    },
  });

export async function handleTopTracks(env: SpotifyEnv): Promise<Response> {
  const { SPOTIFY_CLIENT_ID: id, SPOTIFY_CLIENT_SECRET: secret, SPOTIFY_REFRESH_TOKEN: refresh } = env;
  if (!id || !secret || !refresh) {
    return json(503, { message: "Spotify is not configured: set SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET and SPOTIFY_REFRESH_TOKEN." });
  }
  if (cached && Date.now() - cached.at < CACHE_SECONDS * 1000) {
    return json(200, { tracks: cached.tracks, albums: cached.albums }, true);
  }

  try {
    const tokenRes = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        Authorization: `Basic ${btoa(`${id}:${secret}`)}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh }).toString(),
    });
    if (!tokenRes.ok) {
      return json(502, { message: `Spotify refused the refresh token (${tokenRes.status}). Run scripts/spotify-auth.mjs again.` });
    }
    const { access_token } = (await tokenRes.json()) as { access_token: string };

    const auth = { headers: { Authorization: `Bearer ${access_token}` } };
    const [songsRes, albumsRes] = await Promise.all([fetch(SONGS_URL, auth), fetch(ALBUMS_URL, auth)]);
    if (!songsRes.ok || !albumsRes.ok) {
      return json(502, { message: `Spotify top tracks request failed (${songsRes.ok ? albumsRes.status : songsRes.status}).` });
    }
    const songs = (await songsRes.json()) as { items?: any[] };
    const tracks: TopTrack[] = (songs.items ?? []).slice(0, LIST_SIZE).map((t) => ({
      id: t.id,
      title: t.name,
      artist: names(t.artists),
      album: t.album?.name ?? "",
      year: year(t.album?.release_date),
      cover: cover(t.album),
      url: t.external_urls?.spotify ?? "",
      duration: Math.round((t.duration_ms ?? 0) / 1000) || undefined,
    }));
    const albums = topAlbums(((await albumsRes.json()) as { items?: any[] }).items ?? []);

    cached = { at: Date.now(), tracks, albums };
    return json(200, { tracks, albums }, true);
  } catch (e) {
    return json(502, { message: `Could not reach Spotify: ${e instanceof Error ? e.message : String(e)}` });
  }
}
