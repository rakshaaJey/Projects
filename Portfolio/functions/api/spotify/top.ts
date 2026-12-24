// Cloudflare Pages Function: GET /api/spotify/top in PRODUCTION (and preview
// deployments). The handler itself lives in src/server/spotify.ts so the dev
// server can run the same code.
//
// Configuration (Workers & Pages -> <project> -> Settings -> Variables and Secrets),
// all three required, added as Secrets:
//   SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN
// Variables apply to the next deployment, so redeploy after adding them.

import { handleTopTracks, type SpotifyEnv } from "../../../src/server/spotify.ts";

type PagesContext = { env: SpotifyEnv };

export const onRequestGet = async ({ env }: PagesContext): Promise<Response> => handleTopTracks(env);
