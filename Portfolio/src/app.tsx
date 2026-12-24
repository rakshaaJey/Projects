import { useState, useEffect, useRef } from "preact/hooks";
import type { ComponentChildren } from "preact";

import ieIcon from "./assets/desktop/System Information.png";
import folderIcon from "./assets/desktop/My Documents.png";
import notepadIcon from "./assets/desktop/Generic Text Document.png";
import contact from "./assets/desktop/Search for people.png";
import music from "./assets/desktop/My Music.png";
import games from "./assets/desktop/Game Controller.png";
import journalIcon from "./assets/desktop/Journal Note.png";
import videoIcon from "./assets/desktop/Generic Video.png";
import helpIcon from "./assets/desktop/HLP.png";
import faxIcon from "./assets/desktop/Fax Sender Information.png";
import jobIcon from "./assets/desktop/Briefcase.png";

import bg3 from "./assets/games/bg3.jpg";
import stardewValley from "./assets/games/stardewValley.png";
import cs2 from "./assets/games/Cs2.jpg";
import eldenRing from "./assets/games/eldenRing.jpg";
import balatro from "./assets/games/balatro.jpg";
import marvelRivals from "./assets/games/marvelRivals.jpg";
import itTakesTwo from "./assets/games/itTakesTwo.jpg";
import ballXPit from "./assets/games/ballXPit.jpg";
import slimeRancher2 from "./assets/games/slimeRancher2.jpg";
import divinityOS2 from "./assets/games/divinityOS2.jpg";
import valorant from "./assets/games/valorant.jpg";
import pokemonBlack2 from "./assets/games/pokemonBlack2.jpg";
import fireEmblemThreeHouses from "./assets/games/fireEmblemThreeHouses.jpg";
import fireEmblemFortunesWeave from "./assets/games/fireEmblemFortunesWeave.jpg";
import pokemonPokopia from "./assets/games/pokemonPokopia.jpg";

import gameReviews from "./data/game-reviews.json";

import { DraggableIcon } from "./draggable";
import { WordResume } from "./resume";
import { RESUME_JOBS } from "./data/resumes";
import blissWallpaper from "./assets/background.webp";
import galaxyWallpaper from "./assets/background 2.jpg";
import "./app.css";

/**
 * Desktop backgrounds, picked from the menu the My Portfolio button opens. `dark` flips the icon
 * labels to white so they stay readable; set it on any background black text would be lost on.
 */
const WALLPAPERS: { id: string; name: string; background: string; dark: boolean }[] = [
  { id: "bliss", name: "Bliss", background: `url("${blissWallpaper}") center / cover no-repeat`, dark: false },
  { id: "galaxy", name: "Galaxy", background: `#000 url("${galaxyWallpaper}") center / cover no-repeat`, dark: true },
  { id: "classic", name: "Classic Blue", background: "#3a6ea5", dark: true },
  { id: "midnight", name: "Midnight", background: "linear-gradient(to bottom, #0a0f2c 0%, #2a1b4d 60%, #5a2d5c 100%)", dark: true },
  { id: "sand", name: "Desert Sand", background: "linear-gradient(to bottom, #f6e3b4 0%, #e8c98a 55%, #d9a866 100%)", dark: false },
];
const WALLPAPER_KEY = "portfolio-wallpaper";

/** The background chosen on an earlier visit, or the first one. */
function getSavedWallpaper() {
  try {
    const saved = localStorage.getItem(WALLPAPER_KEY);
    if (saved && WALLPAPERS.some((w) => w.id === saved)) return saved;
  } catch {
    // Storage is blocked (private browsing, embedded view): fall through to the default.
  }
  return WALLPAPERS[0].id;
}

const TASKBAR_H = 60;
const ICON_W = 80;
const ICON_H = 90;
const GRID_X = 90;
const GRID_Y = 100;
/** Phones: the taskbar's height and the margin around the icon grid (see the mobile rules in app.css). */
const MOBILE_TASKBAR_H = 50;
const MOBILE_PAD = 10;

/**
 * The same test as the mobile media queries in app.css: a narrow screen, or a short one (a
 * phone held sideways is wider than 768px but has no room for desktop-style windows).
 */
const MOBILE_QUERY = "(max-width: 768px), (max-height: 500px)";

function isMobileViewport() {
  return window.matchMedia(MOBILE_QUERY).matches;
}

/**
 * How much larger than their base size the desktop icons and taskbar are drawn. The base
 * sizes suit a 1440x810 viewport; bigger monitors scale up in proportion, to at most 2.5x.
 * Phones keep the base size (their layout has its own sizes in app.css).
 */
function getUiScale() {
  if (isMobileViewport()) return 1;
  return clamp(Math.min(window.innerWidth / 1440, window.innerHeight / 810), 1, 2.5);
}

function snap(value: number, grid: number) {
  return Math.round(value / grid) * grid;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

function useIsMobile() {
  const [mobile, setMobile] = useState(isMobileViewport);
  useEffect(() => {
    const handler = () => setMobile(isMobileViewport());
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return mobile;
}

/** Where desktop icons may sit: a grid of cells, each big enough for an icon and its label. */
type IconGrid = {
  mobile: boolean;
  /** Gap between the screen edge and the first cell. */
  pad: number;
  gx: number;
  gy: number;
  /** Left and top of the last cell that fits wholly on screen above the taskbar. */
  lastX: number;
  lastY: number;
};

function getIconGrid(uiScale: number): IconGrid {
  const mobile = isMobileViewport();
  const pad = mobile ? MOBILE_PAD : 0;
  const gx = Math.round(GRID_X * uiScale);
  const gy = Math.round(GRID_Y * uiScale);
  const maxX = window.innerWidth - ICON_W * uiScale;
  const maxY = window.innerHeight - (mobile ? MOBILE_TASKBAR_H : TASKBAR_H * uiScale) - ICON_H * uiScale;
  // Icons only ever sit on grid lines. Clamping to the raw edge instead would let an icon at
  // the edge land less than a cell from its neighbour, with one label drawn over the other.
  return {
    mobile,
    pad,
    gx,
    gy,
    lastX: pad + Math.max(0, Math.floor((maxX - pad) / gx)) * gx,
    lastY: pad + Math.max(0, Math.floor((maxY - pad) / gy)) * gy,
  };
}

const cellKey = (x: number, y: number) => `${x},${y}`;

/** A random cell no icon is in; scans for one when the random tries keep hitting taken cells. */
function getFreeCell(grid: IconGrid, taken: Set<string>): [number, number] {
  const cols = Math.round((grid.lastX - grid.pad) / grid.gx) + 1;
  const rows = Math.round((grid.lastY - grid.pad) / grid.gy) + 1;
  const at = (col: number, row: number): [number, number] => [grid.pad + col * grid.gx, grid.pad + row * grid.gy];

  for (let attempts = 0; attempts < 100; attempts++) {
    const cell = at(Math.floor(Math.random() * cols), Math.floor(Math.random() * rows));
    if (!taken.has(cellKey(...cell))) return cell;
  }
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cell = at(col, row);
      if (!taken.has(cellKey(...cell))) return cell;
    }
  }
  return at(0, 0);
}

/** A fresh layout: tidy rows on phones, scattered over the desktop elsewhere. */
function placeIcons(icons: IconData[], grid: IconGrid): IconData[] {
  if (grid.mobile) {
    // Two columns when they fit above the taskbar; more, shorter columns when the screen is short.
    const rows = Math.round((grid.lastY - grid.pad) / grid.gy) + 1;
    const cols = Math.max(2, Math.ceil(icons.length / rows));
    return icons.map((icon, i) => ({
      ...icon,
      x: grid.pad + (i % cols) * grid.gx,
      y: grid.pad + Math.floor(i / cols) * grid.gy,
    }));
  }
  const taken = new Set<string>();
  return icons.map((icon) => {
    const [x, y] = getFreeCell(grid, taken);
    taken.add(cellKey(x, y));
    return { ...icon, x, y };
  });
}

/** After the screen changes size: keeps each icon in its cell, and rehomes the ones now off screen. */
function refitIcons(icons: IconData[], from: IconGrid, to: IconGrid): IconData[] {
  const moved = icons.map((icon) => ({
    ...icon,
    x: to.pad + Math.round((icon.x - from.pad) / from.gx) * to.gx,
    y: to.pad + Math.round((icon.y - from.pad) / from.gy) * to.gy,
  }));
  const fits = (icon: IconData) => icon.x <= to.lastX && icon.y <= to.lastY;
  if (to.mobile) return moved.every(fits) ? moved : placeIcons(icons, to);

  const taken = new Set<string>();
  return moved.map((icon) => {
    let { x, y } = icon;
    if (!fits(icon) || taken.has(cellKey(x, y))) [x, y] = getFreeCell(to, taken);
    taken.add(cellKey(x, y));
    return { ...icon, x, y };
  });
}

type IconData = {
  id: string;
  img: string;
  label: string;
  x: number;
  y: number;
};

type WindowData = {
  id: string;
  title: string;
  /** Hidden but still open: it keeps its place, size and contents until its taskbar button brings it back. */
  minimized?: boolean;
};

type WindowProps = {
  title: string;
  children: ComponentChildren;
  onClose: () => void;
  onMinimize: () => void;
  minimized?: boolean;
  onFocus?: () => void;
  zIndex?: number;
  /** Extra class on the content area, for windows that bring their own chrome (the Word resume). */
  contentClass?: string;
};

/** Content-area class per window, for windows styled as a whole program (see app.css). */
const WINDOW_CONTENT_CLASS: Record<string, string> = {
  notepad: "is-word",
  contact: "is-card",
  music: "is-player",
  about: "is-profile",
  games: "is-steam",
  folder: "is-explorer",
  jobs: "is-explorer",
  clubs: "is-notebook",
};

/** Tabs along the top of the Address Book contact card; only Summary is real. */
const CARD_TABS = ["Summary", "Name", "Home", "Business", "Personal", "Other", "Digital IDs"];

const CONTACT_FIELDS: { label: string; value: string; href?: string }[] = [
  { label: "E-Mail", value: "rakshaajeyarajah@gmail.com", href: "mailto:rakshaajeyarajah@gmail.com" },
  { label: "LinkedIn", value: "Rakshaa Jeyarajah", href: "https://www.linkedin.com/in/rakshaa-jeyarajah-880427250/" },
  { label: "GitHub", value: "RakshaaJey", href: "https://github.com/rakshaaJey" },
  { label: "X/Twitter", value: "SpaceRock", href: "https://x.com/sp4cer0ck?s=21&t=tc9N0VsXk2wx8TYMiyL5LQ" },
  { label: "Discord", value: "space_rock" },
];

/** A song or album in the music window; the shape /api/spotify/top returns (see src/server/spotify.ts). */
interface MyRecord {
  id: string;
  title: string;
  artist: string;
  year: number;
  cover: string;
  url: string;
  /** Length in seconds; songs only. */
  duration?: number;
}

/** "m:ss" for the player's time readouts. */
const playTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/**
 * Rakshaa's top Spotify songs or albums as a 90s desktop CD player (after the
 * reference picture in assets/music): a red title strip, grey bevelled panel,
 * the cover beside a spinning disc, volume and transport buttons, Artist and
 * Title fields, a progress slider, and the ranked list below. Nothing actually
 * plays; the buttons move through the list and run the timer.
 */
type MusicKind = "songs" | "albums";
const MUSIC_TABS: { kind: MusicKind; label: string; period: string }[] = [
  { kind: "songs", label: "Top Songs", period: "last 4 weeks" },
  { kind: "albums", label: "Top Albums", period: "last 6 months" },
];
const VOLUME_STEPS = 8;

function VinylPlayer({
  records,
  status,
  kind,
  onKind,
}: {
  records: MyRecord[];
  status: "loading" | "error" | "ready";
  kind: MusicKind;
  onKind: (kind: MusicKind) => void;
}) {
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [volume, setVolume] = useState(6);
  const [liked, setLiked] = useState<string[]>([]);
  const record = records[Math.min(current, records.length - 1)];
  const duration = record?.duration;

  useEffect(() => {
    if (!playing || !record) return;
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [playing, record]);

  // Songs carry a real length, so the player moves on when one runs out.
  useEffect(() => {
    if (!duration || elapsed < duration) return;
    setCurrent((c) => (c + 1) % records.length);
    setElapsed(0);
  }, [elapsed, duration, records.length]);

  const period = MUSIC_TABS.find((t) => t.kind === kind)?.period;
  const header = (
    <>
      <div class="player-bar">
        <span>{kind === "songs" ? "Song" : "Album"}</span>
        <span class="player-bar-note">
          Top {records.length || 10} on Spotify · {period}
        </span>
      </div>
      <div class="player-tabs" role="tablist" aria-label="Music lists">
        {MUSIC_TABS.map((t) => (
          <button
            type="button"
            role="tab"
            key={t.kind}
            class={`player-tab ${t.kind === kind ? "is-active" : ""}`}
            aria-selected={t.kind === kind}
            onClick={() => onKind(t.kind)}
          >
            {t.label}
          </button>
        ))}
      </div>
    </>
  );

  // Until the list loads (or if it can't), the panel says so instead of showing an entry.
  if (status !== "ready" || !record) {
    return (
      <div class="player">
        {header}
        <p class="player-field player-message">
          {status === "error" ? `Couldn't load my top ${kind}. Try again later.` : `Loading my top ${kind}…`}
        </p>
      </div>
    );
  }

  function select(index: number) {
    setCurrent((index + records.length) % records.length);
    setElapsed(0);
    setPlaying(true);
  }

  function shuffle() {
    if (records.length < 2) return;
    let next = current;
    while (next === current) next = Math.floor(Math.random() * records.length);
    select(next);
  }

  function seek(seconds: number) {
    setElapsed((s) => clamp(s + seconds, 0, duration ?? s + seconds));
  }

  function toggleLike() {
    setLiked((ids) => (ids.includes(record.id) ? ids.filter((id) => id !== record.id) : [...ids, record.id]));
  }

  // Albums have no single length, so their slider shows the place in the list instead.
  const progress = duration ? Math.min(elapsed / duration, 1) : (current + 1) / records.length;
  const isLiked = liked.includes(record.id);

  return (
    <div class="player">
      {header}

      <div class="player-main">
        <a class="player-cover" href={record.url} target="_blank" rel="noopener noreferrer" title={`Open ${record.title} on Spotify`}>
          <img src={record.cover} alt={record.title} />
        </a>

        <div class="player-side">
          <div class="player-deck">
            <div class="player-disc-col" aria-hidden="true">
              <span class={`player-cd ${playing ? "is-spinning" : ""}`} />
              <span class="player-drive" />
            </div>
            <div class="player-volume">
              <div class="player-volume-btns">
                <button type="button" class="player-btn" aria-label="Volume up" onClick={() => setVolume((v) => Math.min(v + 1, VOLUME_STEPS))}>
                  +
                </button>
                <button type="button" class="player-btn" aria-label="Volume down" onClick={() => setVolume((v) => Math.max(v - 1, 0))}>
                  −
                </button>
              </div>
              <span class="player-level" aria-hidden="true">
                <span style={{ height: `${(volume / VOLUME_STEPS) * 100}%` }} />
              </span>
            </div>
          </div>

          <div class="player-buttons">
            <button type="button" class="player-btn is-wide" aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying((p) => !p)}>
              {playing ? "❚❚" : "▶"}
            </button>
            <button type="button" class="player-btn" aria-label="Shuffle" onClick={shuffle}>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M1 4h3l6 8h3M1 12h3l6-8h3M11 2l2 2-2 2M11 10l2 2-2 2" />
              </svg>
            </button>
            <button type="button" class="player-btn" aria-label="Repeat" disabled>
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8a5 5 0 0 1 9-3M13 8a5 5 0 0 1-9 3M12 1v4H8M4 15v-4h4" />
              </svg>
            </button>
            <button type="button" class="player-btn" aria-label="Previous" onClick={() => select(current - 1)}>
              <svg class="is-solid" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2 3h2v10H2zM9 3v10L4 8zM14 3v10L9 8z" />
              </svg>
            </button>
            <button type="button" class="player-btn" aria-label="Back 10 seconds" disabled={!duration} onClick={() => seek(-10)}>
              <svg class="is-solid" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M8 3v10L2 8zM14 3v10L8 8z" />
              </svg>
            </button>
            <button type="button" class="player-btn" aria-label="Forward 10 seconds" disabled={!duration} onClick={() => seek(10)}>
              <svg class="is-solid" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2 3l6 5-6 5zM8 3l6 5-6 5z" />
              </svg>
            </button>
            <button type="button" class="player-btn" aria-label="Next" onClick={() => select(current + 1)}>
              <svg class="is-solid" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M12 3h2v10h-2zM2 3l5 5-5 5zM7 3l5 5-5 5z" />
              </svg>
            </button>
            <button type="button" class={`player-btn player-heart ${isLiked ? "is-on" : ""}`} aria-label="Like" aria-pressed={isLiked} onClick={toggleLike}>
              ♥
            </button>
          </div>
        </div>
      </div>

      <dl class="player-fields">
        <div>
          <dt>Artist:</dt>
          <dd class="player-field">
            <span>{record.artist}</span>
            <i class="player-drop" aria-hidden="true" />
          </dd>
        </div>
        <div>
          <dt>Title:</dt>
          <dd class="player-field">
            <span>{record.title}</span>
            <i class="player-drop" aria-hidden="true" />
          </dd>
        </div>
      </dl>

      <div class="player-progress">
        <span>{duration ? playTime(elapsed) : `#${current + 1}`}</span>
        <span class="player-slider" aria-hidden="true">
          <span class="player-slider-fill" style={{ width: `${progress * 100}%` }} />
          <span class="player-thumb" style={{ left: `${progress * 100}%` }} />
        </span>
        <span>{duration ? playTime(duration) : `of ${records.length}`}</span>
      </div>

      <ol class="player-playlist" aria-label={kind === "songs" ? "Top songs" : "Top albums"}>
        {records.map((r, i) => (
          <li key={r.id}>
            <button type="button" class={`player-track ${i === current ? "is-current" : ""}`} onClick={() => select(i)}>
              <span class="player-track-num">{i + 1}.</span>
              <span class="player-track-name">
                {r.artist} - {r.title}
              </span>
              <span class="player-track-year">{r.year || ""}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * Rakshaa's games. Steam ones carry hours and achievements from the Steam library (2026-11-20); the rest (Riot, Nintendo) are added as
 * non-Steam games with the hours Rakshaa gave and no achievement data.
 */
type Game = {
  title: string;
  hours: number;
  /** "unlocked/total", or null when the platform has no achievements. */
  achievements: string | null;
  steam: boolean;
  cover: string;
  /** One or two sentences about the game, condensed from its Wikipedia article (2026-11-20). */
  about: string;
};

const GAMES: Game[] = [
  {
    title: "Valorant", hours: 1283, achievements: null, steam: false, cover: valorant,
    about: "A free-to-play 5v5 tactical hero shooter from Riot Games. It borrows Counter-Strike's buy menu and precise gunplay, and adds agents with unique abilities.",
  },
  {
    title: "Baldur's Gate 3", hours: 656.7, achievements: "50/54", steam: true, cover: bg3,
    about: "Larian Studios' role-playing game set in the world of Dungeons & Dragons. Your party searches for a cure for the mind flayer parasites infecting their brains, solo or in co-op.",
  },
  {
    title: "Pokémon Black 2", hours: 538, achievements: null, steam: false, cover: pokemonBlack2,
    about: "The first direct sequel in the main Pokémon series, released for the Nintendo DS in 2012. It returns to the Unova region two years after Pokémon Black, with Black Kyurem as its legendary.",
  },
  {
    title: "Stardew Valley", hours: 249.5, achievements: "30/49", steam: true, cover: stardewValley,
    about: "A farm life sim where you inherit your grandfather's run-down farm. You grow crops, raise animals, fish and mine, and get to know (and maybe marry) the townspeople.",
  },
  {
    title: "Fire Emblem: Three Houses", hours: 247, achievements: null, steam: false, cover: fireEmblemThreeHouses,
    about: "A tactical RPG for the Nintendo Switch where you teach at a military academy. You lead one of three student houses through turn-based battles that shape the fate of the continent.",
  },
  {
    title: "Counter-Strike 2", hours: 167.3, achievements: "1/1", steam: true, cover: cs2,
    about: "Valve's free-to-play tactical shooter and the successor to CS:GO. Counter-Terrorists and Terrorists face off in objective-based rounds.",
  },
  {
    title: "Elden Ring", hours: 159.7, achievements: "25/42", steam: true, cover: eldenRing,
    about: "FromSoftware's open-world action RPG, with worldbuilding by George R. R. Martin. You cross the Lands Between to restore the shattered Elden Ring and become Elden Lord.",
  },
  {
    title: "Marvel Rivals", hours: 120.4, achievements: "16/49", steam: true, cover: marvelRivals,
    about: "NetEase's free-to-play 6v6 hero shooter with a roster of Marvel heroes and villains. Teams combine abilities and team-ups on destructible maps.",
  },
  {
    title: "Balatro", hours: 109.9, achievements: "27/31", steam: true, cover: balatro,
    about: "A poker-themed roguelike deck-builder from solo developer LocalThunk. You play poker hands to hit score targets, and build wild combos with Jokers along the way.",
  },
  {
    title: "It Takes Two", hours: 92.6, achievements: "10/20", steam: true, cover: itTakesTwo,
    about: "Hazelight's co-op-only action-adventure about Cody and May, a couple on the brink of divorce. Turned into dolls, they have to work together to get back to their bodies.",
  },
  {
    title: "BALL x PIT", hours: 85, achievements: "63/63", steam: true, cover: ballXPit,
    about: "A roguelike that mixes Arkanoid-style ball bouncing with city building. Resources from each run upgrade your town, unlocking new characters and abilities.",
  },
  {
    title: "Pokémon Pokopia", hours: 62, achievements: null, steam: false, cover: pokemonPokopia,
    about: "A cozy Pokémon life sim for the Nintendo Switch 2. A Ditto transformed into a human rebuilds a post-apocalyptic world with the Pokémon it meets.",
  },
  {
    title: "Slime Rancher 2", hours: 56.8, achievements: "27/27", steam: true, cover: slimeRancher2,
    about: "The sequel to Slime Rancher, a first-person farm sim about collecting and raising adorable slimes. Beatrix LeBeau explores the mysterious Rainbow Island.",
  },
  {
    title: "Divinity: Original Sin 2", hours: 35.1, achievements: "9/97", steam: true, cover: divinityOS2,
    about: "Larian Studios' turn-based RPG, and a spiritual predecessor to Baldur's Gate 3. You play a persecuted Source magic user fighting the monstrous Voidwoken in the world of Rivellon.",
  },
  {
    title: "Fire Emblem: Fortune's Weave", hours: 15.2, achievements: null, steam: false, cover: fireEmblemFortunesWeave,
    about: "A 2026 tactical RPG for the Nintendo Switch 2, set in the same world as Three Houses. Four warriors fight in the Dagdan Empire's Heroic Games to win their heart's desire.",
  },
];

type GameSort = "hours" | "name" | "achievements";

/** Unlocked / total, or null with no achievement data. */
function achievementProgress(g: Game): { got: number; total: number; share: number } | null {
  if (!g.achievements) return null;
  const [got, total] = g.achievements.split("/").map(Number);
  return total ? { got, total, share: got / total } : null;
}

/**
 * Rakshaa's own reviews, written in src/data/game-reviews.json and keyed by the
 * game's title exactly as in GAMES. `recommended` is true (thumbs up), false
 * (thumbs down), a score such as "10/10", or null (no verdict). A game with
 * neither a verdict nor review text shows no panel.
 */
type GameReview = { recommended?: boolean | string | null; review?: string };
const REVIEWS = gameReviews as Record<string, GameReview>;

const STEAM_MENUS = ["Steam", "View", "Friends", "Games", "Help"];

/**
 * The games window as an old (circa 2011) Steam client library: a menu bar,
 * a searchable and sortable game list on the left, and the
 * selected game's page on the right. The menus, tabs and Play button are decorative.
 */
function SteamLibrary() {
  const [sort, setSort] = useState<GameSort>("hours");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(GAMES[0].title);

  const q = query.trim().toLowerCase();
  const games = GAMES.filter((g) => !q || g.title.toLowerCase().includes(q)).sort((a, b) => {
    if (sort === "name") return a.title.localeCompare(b.title);
    if (sort === "achievements") return (achievementProgress(b)?.share ?? -1) - (achievementProgress(a)?.share ?? -1) || b.hours - a.hours;
    return b.hours - a.hours;
  });
  const game = GAMES.find((g) => g.title === selected) ?? GAMES[0];
  const progress = achievementProgress(game);
  const review = REVIEWS[game.title];
  const reviewText = review?.review?.trim();
  const verdict = review?.recommended;
  const score = typeof verdict === "string" && verdict.trim() ? verdict.trim() : null;
  const hasVerdict = typeof verdict === "boolean" || score !== null;

  return (
    <div class="stm">
      <div class="stm-chrome" aria-hidden="true">
        <div class="stm-menu">
          {STEAM_MENUS.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
      </div>

      <div class="stm-body">
        <aside class="stm-side">
          <input
            class="stm-search"
            type="search"
            placeholder="Search"
            aria-label="Search games"
            value={query}
            onInput={(e) => setQuery((e.currentTarget as HTMLInputElement).value)}
          />
          <label class="stm-sort">
            <span>ALL GAMES</span>
            <select aria-label="Sort games" value={sort} onChange={(e) => setSort((e.currentTarget as HTMLSelectElement).value as GameSort)}>
              <option value="hours">by hours played</option>
              <option value="name">by name</option>
              <option value="achievements">by achievements</option>
            </select>
          </label>
          <ul class="stm-list">
            {games.map((g) => (
              <li key={g.title}>
                <button type="button" class={`stm-item ${g.title === game.title ? "is-selected" : ""}`} onClick={() => setSelected(g.title)}>
                  <img src={g.cover} alt="" />
                  <span>{g.title}</span>
                </button>
              </li>
            ))}
            {games.length === 0 && <li class="stm-none">No games match "{query}"</li>}
          </ul>
          <div class="stm-add" aria-hidden="true">
            + ADD A GAME...
          </div>
        </aside>

        <section class="stm-main" aria-label={game.title}>
          <div class="stm-hero" style={{ backgroundImage: `url(${game.cover})` }}>
            <img class="stm-hero-cover" src={game.cover} alt="" />
            <h3 class="stm-title">{game.title}</h3>
          </div>

          <div class="stm-playbar">
            <span class="stm-play" title="Not installed on this desktop">
              ▶ PLAY
            </span>
            <div class="stm-stat">
              <span class="stm-stat-label">YOU'VE PLAYED</span>
              <span class="stm-stat-value">{game.hours.toLocaleString()} hours</span>
            </div>
          </div>

          <div class="stm-panel">
            <h4 class="stm-panel-title">ACHIEVEMENTS</h4>
            {progress ? (
              <>
                <p>
                  You have unlocked <b>{progress.got}/{progress.total}</b> ({Math.round(progress.share * 100)}%)
                  {progress.got === progress.total && <span class="stm-perfect">★ Perfect game</span>}
                </p>
                <div class="stm-bar" role="progressbar" aria-valuenow={progress.got} aria-valuemin={0} aria-valuemax={progress.total}>
                  <span style={{ width: `${progress.share * 100}%` }} />
                </div>
              </>
            ) : (
              <p class="stm-muted">{game.steam ? "This game has no achievements." : "Non-Steam game: no achievements available."}</p>
            )}
          </div>

          <div class="stm-panel">
            <h4 class="stm-panel-title">ABOUT THE GAME</h4>
            <p>{game.about}</p>
          </div>

          {(reviewText || hasVerdict) && (
            <div class="stm-panel stm-review">
              <h4 class="stm-panel-title">MY REVIEW</h4>
              {hasVerdict && (
                <p class={`stm-verdict ${score ? "is-score" : verdict ? "is-yes" : "is-no"}`}>
                  <span class="stm-thumb" aria-hidden="true">
                    {score ? "★" : verdict ? "👍" : "👎"}
                  </span>
                  {score ? `Rated ${score}` : verdict ? "Recommended" : "Not Recommended"}
                  <span class="stm-verdict-hours">{game.hours.toLocaleString()} hrs on record</span>
                </p>
              )}
              {reviewText && <p class="stm-review-text">{reviewText}</p>}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

type Project = {
  name: string;
  /** Shown as the file type in the tile and Details pane. */
  kind: string;
  icon: string;
  event?: string;
  award?: string;
  link?: { href: string; label: string };
  bullets: string[];
};

const PROJECTS: Project[] = [
  {
    name: "S&P Inclusion Predictor",
    kind: "Data Science",
    icon: ieIcon,
    event: "Laurier Data Minds 2026",
    award: "2nd Place",
    bullets: [
      "Developed an S&P 500 inclusion prediction model using a two-stage pipeline combining hard eligibility filters with multi-factor scoring",
      "Applied financial screening criteria including market capitalization, domicile, GAAP profitability, liquidity, trading volume, and public float to identify eligible candidate firms",
      "Built a scoring model using sector gap analysis, S&P MidCap 400 membership, profitability margin, market capitalization, and FinBERT-based news sentiment analysis",
      "Created a dashboard/demo to visualize candidate filtering, score breakdowns, and top-ranked predicted S&P 500 additions",
      "Backtested the model across 40 historical S&P inclusion events, with selected additions appearing in the model’s top 10 rankings 78% of the time",
      "Identified limitations and future improvements, including enhanced backtesting, automated weight optimization, and expanded NLP sentiment integration",
    ],
  },
  {
    name: "Deepfake Research Presentation",
    kind: "Research",
    icon: videoIcon,
    event: "Map the System 2026",
    award: "Finalist",
    bullets: [
      "Selected as a finalist for Map the System 2026 for a systems-thinking research project analyzing AI-powered deepfake sexual exploitation in North America",
      "Conducted research on non-consensual intimate-image deepfakes, focusing on technological accessibility, legal gaps, platform accountability, and gender-based harm",
      "Developed system maps, stakeholder maps, an Iceberg Model, and PESTEL analysis to identify root causes, reinforcing loops, and intervention points",
      "Proposed a three-pronged intervention strategy addressing legal reform, stakeholder collaboration, and public awareness through the Six Conditions of Systems Change framework",
      "Presented findings on deepfake NCII, including the role of AI accessibility, weak legal protections, and societal stigma in sustaining online exploitation",
    ],
  },
  {
    name: "Cloud Cost Budgeting Platform",
    kind: "Software",
    icon: ieIcon,
    event: "Magnet Forensics",
    bullets: [
      "Created a budgeting platform that integrated with current cloud cost collection practices to allow users to seamlessly budget cloud costs for the next year",
      "Provides users with a variety of automated forecasts based on trend analysis and moving averages based on current costs",
      "Allows users to export data in various formats to easily integrate with budget keeping practices and data analysis",
      "Leveraged AI solutions to streamline the development process and create a more intuitive user experience",
    ],
  },
  {
    name: "VLR API",
    kind: "Software",
    icon: ieIcon,
    bullets: [
      "Created an unofficial Valorant API for e-sports with easy access to a variety of data surrounding the game, including player stats, match history, kda and more",
    ],
  },
  {
    name: "MR Scraper",
    kind: "Web App",
    icon: helpIcon,
    link: { href: "/mr_scraper/", label: "Open MR Scraper" },
    bullets: [
      "Built a Marvel Rivals scouting tool that looks up a full enemy lineup and shows each player's competitive match history, current and peak rank, and most-played heroes overall and per objective mode",
      "Suggests bans by weighing the lineup's hero pools against the current ranked meta, with one-trick detection and a breakdown of how each score came about",
      "Pulls from two community stats APIs behind same-origin proxies with automatic fallback, caching, and rate-limit handling; built with Preact, TypeScript and Cloudflare Pages Functions",
    ],
  },
  {
    name: "Integrated Case Competition",
    kind: "Case Competition",
    icon: journalIcon,
    award: "Semi Finalist",
    bullets: [
      "Researched, analyzed and presented consumer purchasing and foot traffic trends in the Waterloo Region",
      "Strong quantitative analysis skills as showcased through statistical analysis & projection techniques to provide insight into current and future trends",
      "Presented data surrounding the feasibility, viability, and desirability in a clear, concise, and accurate PowerPoint",
    ],
  },
  {
    name: "Housing Market Predictor",
    kind: "Data Analysis",
    icon: journalIcon,
    event: "DataFest Hackathon 2025",
    award: "2nd Place",
    bullets: [
      "Researched, planned and presented insights surrounding the United States commercial real estate market",
      "Strong quantitative analysis skills as showcased through statistical analysis & projection techniques to provide insight into current and future trends",
      "Researched, collected, analyzed, and summarized information and trends surrounding the commercial real estate market in the United States",
    ],
  },
  {
    name: "Scouting App",
    kind: "Software",
    icon: ieIcon,
    bullets: [
      "Developed a scouting app for my robotics team to easily collect and analyze data on our own and our competitors' robots during competitions",
      "Simple UI & UX allowed for quick and efficient data collection during the fast paced environment of competitions, leading to better strategy decisions and improved robot performance",
    ],
  },
];

const EXPLORER_MENUS = ["File", "Edit", "View", "Favorites", "Tools", "Help"];
const DOCUMENTS_PATH = "C:\\Documents and Settings\\Rakshaa\\My Documents";

/** A desktop window shown as an Explorer folder of write-ups (projects, jobs). */
type Folder = {
  /** The window id, which is also the desktop icon that opens it. */
  id: string;
  /** Folder name, as shown in the address bar and Details pane. */
  title: string;
  /** "a project", "a job": used in the status bar hint. */
  noun: string;
  /** One line for the Details pane when nothing is open. */
  summary: string;
  items: Project[];
};

const FOLDERS: Folder[] = [
  {
    id: "folder",
    title: "Projects",
    noun: "a project",
    summary: `${PROJECTS.length} projects · ${PROJECTS.filter((p) => p.award).length} awards`,
    items: PROJECTS,
  },
  {
    id: "jobs",
    title: "Jobs",
    noun: "a job",
    summary: `${RESUME_JOBS.length} roles · ${RESUME_JOBS[RESUME_JOBS.length - 1].dates.slice(-4)} to now`,
    // Same entries as the resumes, with every bullet: the role is the file name, the employer its type.
    items: RESUME_JOBS.map((j) => ({ name: j.title, kind: j.sub, icon: jobIcon, event: j.dates, bullets: j.bullets })),
  },
];

/**
 * A window as a Windows XP Explorer folder: menu bar, a toolbar whose Back /
 * Forward / Up buttons work, an address bar, the blue task pane on the left,
 * and the folder's items as tiles. Opening a tile shows that item's write-up
 * in place, like opening a file. Used for the projects and jobs windows.
 */
function ExplorerFolder({ folder, openWindow }: { folder: Folder; openWindow: (id: string) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [forward, setForward] = useState<string | null>(null);
  const project = folder.items.find((p) => p.name === open) ?? null;

  function openProject(name: string) {
    setOpen(name);
    setForward(null);
  }
  function back() {
    if (!open) return;
    setForward(open);
    setOpen(null);
  }

  // Links use the same names as the desktop icons they open.
  const otherPlaces = [
    { label: "projects", window: "folder", icon: folderIcon },
    { label: "jobs", window: "jobs", icon: jobIcon },
    { label: "about me", window: "about", icon: ieIcon },
    { label: "resume", window: "notepad", icon: notepadIcon },
    { label: "contact info", window: "contact", icon: contact },
  ].filter((o) => o.window !== folder.id);

  return (
    <div class="exp">
      <div class="exp-menu" aria-hidden="true">
        {EXPLORER_MENUS.map((m) => (
          <span key={m}>
            <u>{m[0]}</u>
            {m.slice(1)}
          </span>
        ))}
      </div>

      <div class="exp-toolbar">
        <button type="button" class="exp-tool" disabled={!open} onClick={back}>
          <span class="exp-arrow is-back" aria-hidden="true" /> Back
        </button>
        <button type="button" class="exp-tool" disabled={!forward || !!open} aria-label="Forward" onClick={() => forward && openProject(forward)}>
          <span class="exp-arrow is-forward" aria-hidden="true" />
        </button>
        <button type="button" class="exp-tool" disabled={!open} aria-label="Up" onClick={back}>
          <span class="exp-up" aria-hidden="true" />
        </button>
        <span class="exp-tool-sep" />
        <span class="exp-tool is-static" aria-hidden="true">
          <span class="exp-search-icon" /> Search
        </span>
        <span class="exp-tool is-static" aria-hidden="true">
          <img src={folderIcon} alt="" /> Folders
        </span>
      </div>

      <div class="exp-address">
        <span class="exp-address-label">
          A<u>d</u>dress
        </span>
        <span class="exp-address-box">
          <img src={open ? (project?.icon ?? folderIcon) : folderIcon} alt="" />
          <span>
            {`${DOCUMENTS_PATH}\\${folder.title}`}
            {project && `\\${project.name}`}
          </span>
        </span>
        <span class="exp-go" aria-hidden="true">
          <span class="exp-go-icon" /> Go
        </span>
      </div>

      <div class="exp-body">
        <aside class="exp-tasks">
          <section class="exp-task-box">
            <h4>File and Folder Tasks</h4>
            <ul aria-hidden="true">
              <li>Make a new folder</li>
              <li>Publish this folder to the Web</li>
              <li>Share this folder</li>
            </ul>
          </section>
          <section class="exp-task-box">
            <h4>Other Places</h4>
            <ul>
              {otherPlaces.map((o) => (
                <li key={o.label}>
                  <button type="button" onClick={() => openWindow(o.window)}>
                    <img src={o.icon} alt="" />
                    {o.label}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section class="exp-task-box">
            <h4>Details</h4>
            {project ? (
              <div class="exp-details">
                <b>{project.name}</b>
                <span>{project.kind}</span>
                {project.event && <span>{project.event}</span>}
                {project.award && <span class="exp-award">🏆 {project.award}</span>}
              </div>
            ) : (
              <div class="exp-details">
                <b>{folder.title}</b>
                <span>File Folder</span>
                <span>{folder.summary}</span>
              </div>
            )}
          </section>
        </aside>

        <section class="exp-main" aria-label={project ? project.name : folder.title}>
          {project ? (
            <article class="exp-doc">
              <header class="exp-doc-head">
                <img src={project.icon} alt="" />
                <div>
                  <h3>{project.name}</h3>
                  <p>
                    {[project.kind, project.event, project.award].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </header>
              <ul>
                {project.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              {project.link && (
                <a class="xp-button exp-doc-link" href={project.link.href} target="_blank" rel="noopener noreferrer">
                  {project.link.label} ↗
                </a>
              )}
            </article>
          ) : (
            <ul class="exp-tiles">
              {folder.items.map((p) => (
                <li key={p.name}>
                  <button type="button" class="exp-tile" onClick={() => openProject(p.name)}>
                    <img src={p.icon} alt="" />
                    <span class="exp-tile-text">
                      <span class="exp-tile-name">{p.name}</span>
                      <span>{p.kind}</span>
                      {(p.event || p.award) && <span>{[p.event, p.award].filter(Boolean).join(" · ")}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div class="exp-status">
        <span>{project ? `${project.bullets.length} items` : `${folder.items.length} objects`}</span>
        <span>{project ? `Click Back to return to ${folder.title}` : `Click ${folder.noun} to open it`}</span>
      </div>
    </div>
  );
}

type Activity = {
  org: string;
  role: string;
  dates: string;
  /** Short name for the notebook divider tab. */
  tab: string;
  /** Short result shown as a rubber stamp on the page. */
  stamp?: string;
  /** Phrase inside one of the bullets to draw in highlighter. */
  highlight?: string;
  bullets: string[];
};

const ACTIVITIES: Activity[] = [
  {
    org: "UW Marvel Rivals E-Sports",
    role: "Manager, E-Sports Operations",
    dates: "Sept 2026 - Present",
    tab: "Marvel Rivals",
    stamp: "4th in Canada 2026",
    highlight: "placed 4th in Canada in 2026",
    bullets: [
      "Team placed 4th in Canada in 2026",
      "Organized tryouts and team building events, using a structured soft-skills rubric to standardize evaluation across evaluators and building team cohesion beyond scrims",
      "Support players in balancing competitive commitments with their academic and work loads, planning practice schedules around their availability to prevent burnout",
      "Built scouting tools that analyze opposing lineups' match histories to recommend bans and counter team comps from hero matchup data, informing strategy and comp building",
    ],
  },
  {
    org: "UW Statistics Club",
    role: "VP of Finance & Marketing Lead",
    dates: "May 2024 - Apr 2026",
    tab: "Stats Club",
    bullets: [
      "Developed and managed the club's budget throughout the semester",
      "Developed and implemented a comprehensive marketing plan that saw a 1100% boost in club engagement",
      "Coordinated with 4 sub-teams to ensure the completion of projects with competing deadlines from initiation to completion within budget, timeline, and scope",
      "Completed a yearly financial audit and analysis to provide insight into club activities to help plan future events to maximize potential club revenues",
    ],
  },
  {
    org: "Alpha Dogs FIRST Robotics",
    role: "Programming Lead",
    dates: "Sept 2018 - Jun 2022",
    tab: "Alpha Dogs",
    stamp: "Top 20 in Canada",
    highlight: "top 20 FIRST Robotics teams in Canada",
    bullets: [
      "Consistently placed within the top 20 FIRST Robotics teams in Canada, with three appearances at the FIRST Robotics World Championship",
      "Developed sponsorship presentations and reports to firms such as Canadian Tire and Husky with a 100% success rate in securing funds",
      "Developed, coordinated and managed an outreach program giving students the opportunity to learn basic STEM skills through delivering a lecture for a robotics convention",
      "Worked cross-functionally across teams to ensure that robot programming matched designs",
      "Led programming team meetings to provide project updates, feedback and planned team workflows to ensure a completed robot at the end of the build season",
      "Planned, developed and implemented a comprehensive Java programming training on object-oriented programming and data structures for high school students on the robotics team",
      "Provided strategy decisions for competitions based on the analysis of data for over 200 matches along with solid judgment and intuition",
    ],
  },
  {
    org: "Music Activity Council",
    role: "Vice President",
    dates: "Sept 2018 - Jun 2022",
    tab: "Music Council",
    bullets: [
      "Planned, organized, and managed a music competition project from initiation to completion within budget, timelines, scope and resources",
      "Participated, contributed, and created events for and initiatives to support the music community",
      "Supported the development of an equitable, diverse and inclusive community",
    ],
  },
];

/** Splits a bullet around the activity's highlighted phrase so it can be drawn in highlighter. */
function withHighlight(text: string, phrase?: string) {
  const at = phrase ? text.indexOf(phrase) : -1;
  if (!phrase || at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark>{phrase}</mark>
      {text.slice(at + phrase.length)}
    </>
  );
}

/**
 * Clubs & activities as a spiral notebook, after the desktop icon: one divider
 * tab per activity along the top, and the selected activity handwritten on a
 * ruled page with the spiral binding down its left edge.
 */
type TimelineItem = { kind: "job" | "club"; title: string; org: string; dates: string; start: number };

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Turns the first "Mon YYYY" in a dates line ("Sept 2026 - Present") into a number that sorts by time. */
function startOf(dates: string) {
  const m = dates.match(/([A-Za-z]{3})[a-z]*\.? (\d{4})/);
  if (!m) return 0;
  return Number(m[2]) * 12 + Math.max(0, MONTHS.indexOf(m[1].toLowerCase()));
}

/**
 * Every job and club in one list, newest first, for the timeline on the about me page. Built
 * from the same data as the jobs and clubs windows, so it stays in step with them. Marvel Rivals
 * is in both; the timeline shows it once, as the job.
 */
const TIMELINE: TimelineItem[] = [
  ...RESUME_JOBS.map((j) => ({ kind: "job" as const, title: j.title, org: j.sub, dates: j.dates, start: startOf(j.dates) })),
  ...ACTIVITIES.filter((a) => a.tab !== "Marvel Rivals").map((a) => ({
    kind: "club" as const,
    title: a.role,
    org: a.org,
    dates: a.dates,
    start: startOf(a.dates),
  })),
].sort((a, b) => b.start - a.start);

function ClubsNotebook() {
  const [selected, setSelected] = useState(0);
  const page = ACTIVITIES[selected];

  // The curled corner sits at the paper's bottom right, so it steps left of the page's scrollbar
  // whenever the page is long enough to have one.
  const pageRef = useRef<HTMLElement>(null);
  const [scrollbarWidth, setScrollbarWidth] = useState(0);
  useEffect(() => {
    const el = pageRef.current;
    if (!el) return;
    const measure = () => setScrollbarWidth(el.offsetWidth - el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [selected]);

  return (
    <div class="nb">
      <div class="nb-tabs" role="tablist" aria-label="Clubs and activities">
        {ACTIVITIES.map((a, i) => (
          <button
            type="button"
            role="tab"
            key={a.org}
            class={`nb-tab ${i === selected ? "is-active" : ""}`}
            aria-selected={i === selected}
            onClick={() => setSelected(i)}
          >
            {a.tab}
          </button>
        ))}
      </div>

      <div class="nb-book">
        <div class="nb-spiral" aria-hidden="true" />
        <article class="nb-page" role="tabpanel" key={page.org} ref={pageRef}>
          <header class="nb-head">
            <div>
              <h3>{page.org}</h3>
              <p>
                {page.role} · {page.dates}
              </p>
            </div>
            {page.stamp && <div class="nb-stamp">{page.stamp}</div>}
          </header>
          <ul>
            {page.bullets.map((b) => (
              <li key={b}>{withHighlight(b, page.highlight)}</li>
            ))}
          </ul>
        </article>
        {/* The page's bottom-right corner, curled up: flips to the next club, round to the first after the last. */}
        <button
          type="button"
          class="nb-curl"
          aria-label="Flip to the next club"
          title="Flip to the next club"
          style={{ right: `${scrollbarWidth}px` }}
          onClick={() => setSelected((selected + 1) % ACTIVITIES.length)}
        />
      </div>
    </div>
  );
}

/**
 * A small looping animation in the welcome popup: a pretend desktop where a pointer opens a
 * window, moves it, minimizes it to the taskbar, brings it back and closes it, with a caption
 * for each step. Phones get a portrait version without the dragging, since windows there fill
 * the screen. All of it is CSS (see .demo in app.css) and purely illustrative.
 */
function HelpDemo({ mobile }: { mobile: boolean }) {
  const captions = mobile
    ? ["Tap an icon to open its window", "Minimize it to get back to the desktop", "Tap its taskbar button to bring it back", "Close it when you're done"]
    : ["Click an icon to open its window", "Drag the title bar to move it, or pull an edge to resize", "Minimize it, then bring it back from the taskbar", "Close it when you're done"];
  return (
    <div class={`demo ${mobile ? "is-phone" : ""}`} aria-hidden="true">
      <div class="demo-screen" style={{ backgroundImage: `url("${blissWallpaper}")` }}>
        <div class="demo-icon">
          <img src={folderIcon} alt="" />
          <span>projects</span>
        </div>
        <div class="demo-window">
          <div class="demo-titlebar">
            <span>projects</span>
            <i class="demo-ctl is-min" />
            {!mobile && <i class="demo-ctl is-max" />}
            <i class="demo-ctl is-close" />
          </div>
          <div class="demo-content">
            <span />
            <span />
            <span />
          </div>
        </div>
        <div class="demo-taskbar">
          <span class="demo-start">My Portfolio</span>
          <span class="demo-task">
            <img src={folderIcon} alt="" />
            {!mobile && "projects"}
          </span>
        </div>
        <div class="demo-cursor">
          <span class="demo-click" />
        </div>
      </div>
      <div class="demo-captions">
        {captions.map((c, i) => (
          <span key={c} class={`demo-caption is-${i + 1}`}>
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

type ResizeHandle = "left" | "right" | "top" | "bottom" | "corner";

/** Smallest size a window can be resized to. */
const WINDOW_MIN = { w: 260, h: 160 };

/** The space windows live in: the screen above the taskbar. */
function getWindowArea() {
  const taskbar = document.querySelector(".taskbar");
  return {
    w: window.innerWidth,
    h: taskbar ? taskbar.getBoundingClientRect().top : window.innerHeight - TASKBAR_H * getUiScale(),
  };
}

/** Shrinks and moves a window just enough that all of it is on screen. */
function fitWindow(box: { x: number; y: number; w: number; h: number }) {
  const area = getWindowArea();
  const w = Math.min(box.w, area.w);
  const h = Math.min(box.h, area.h);
  return { x: clamp(box.x, 0, area.w - w), y: clamp(box.y, 0, area.h - h), w, h };
}

function XPWindow({ title, children, onClose, onMinimize, minimized, onFocus, zIndex, contentClass }: WindowProps) {
  const isMobile = useIsMobile();
  /** Filling the screen above the taskbar; the window's own place and size are kept for when it is restored. */
  const [maximized, setMaximized] = useState(false);
  const [initial] = useState(() => fitWindow({ x: 180, y: 100, w: 600, h: 520 }));
  const [pos, setPos] = useState({ x: initial.x, y: initial.y });
  const [size, setSize] = useState({ w: initial.w, h: initial.h });

  // The screen got smaller (or the browser window did): pull the window back inside it.
  useEffect(() => {
    const handler = () => {
      const next = fitWindow({ ...pos, ...size });
      if (next.x !== pos.x || next.y !== pos.y) setPos({ x: next.x, y: next.y });
      if (next.w !== size.w || next.h !== size.h) setSize({ w: next.w, h: next.h });
    };
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, [pos.x, pos.y, size.w, size.h]);
  const [dragging, setDragging] = useState(false);
  /** Which handle is being pulled: one of the four edges, or the bottom-right corner. */
  const [resizing, setResizing] = useState<ResizeHandle | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  /** When the title bar was last pressed, to spot a double-click. */
  const lastTitlePress = useRef(0);

  function startDrag(e: MouseEvent) {
    if (isMobile) return;
    e.preventDefault();
    // Two presses in quick succession: maximize, or restore.
    const now = Date.now();
    const doubled = now - lastTitlePress.current < 400;
    lastTitlePress.current = doubled ? 0 : now;
    if (doubled) {
      setDragging(false);
      setMaximized((m) => !m);
      return;
    }
    if (maximized) return;
    setDragging(true);
    setOffset({ x: e.clientX - pos.x, y: e.clientY - pos.y });
  }

  function startResize(e: MouseEvent, handle: ResizeHandle) {
    if (isMobile || maximized) return;
    e.preventDefault();
    e.stopPropagation();
    onFocus?.();
    setResizing(handle);
  }

  useEffect(() => {
    function handleMove(e: MouseEvent) {
      const area = getWindowArea();

      // Dragging stops at the screen edges and the taskbar, so no part of the window leaves the screen.
      if (dragging) {
        setPos({
          x: clamp(e.clientX - offset.x, 0, Math.max(0, area.w - size.w)),
          y: clamp(e.clientY - offset.y, 0, Math.max(0, area.h - size.h)),
        });
      }

      // Resizing stops there too: the corner can go no further than the screen's right edge or the taskbar.
      if (resizing) {
        let { x, y } = pos;
        let { w, h } = size;
        const right = x + w;
        const bottom = y + h;
        if (resizing === "right" || resizing === "corner") {
          w = clamp(e.clientX - x, Math.min(WINDOW_MIN.w, area.w - x), area.w - x);
        }
        if (resizing === "bottom" || resizing === "corner") {
          h = clamp(e.clientY - y, Math.min(WINDOW_MIN.h, area.h - y), area.h - y);
        }
        // The left and top edges move while the opposite edge stays put, out to the screen edge at most.
        if (resizing === "left") {
          x = clamp(e.clientX, 0, Math.max(0, right - WINDOW_MIN.w));
          w = right - x;
        }
        if (resizing === "top") {
          y = clamp(e.clientY, 0, Math.max(0, bottom - WINDOW_MIN.h));
          h = bottom - y;
        }
        if (x !== pos.x || y !== pos.y) setPos({ x, y });
        if (w !== size.w || h !== size.h) setSize({ w, h });
      }
    }

    function stop() {
      setDragging(false);
      setResizing(null);
    }

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", stop);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", stop);
    };
  }, [dragging, resizing, offset.x, offset.y, pos.x, pos.y, size.w, size.h]);

  return (
    <div
      class={`xp-window ${maximized ? "is-maximized" : ""}`}
      onMouseDown={(e) => {
        onFocus?.();
        // A press on the window's own 2px border (not on anything inside it) resizes from the nearest edge.
        if (e.target !== e.currentTarget) return;
        const distances: [ResizeHandle, number][] = [
          ["left", e.clientX - pos.x],
          ["right", pos.x + size.w - e.clientX],
          ["top", e.clientY - pos.y],
          ["bottom", pos.y + size.h - e.clientY],
        ];
        startResize(e, distances.sort((a, b) => a[1] - b[1])[0][0]);
      }}
      style={{
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        width: `${size.w}px`,
        height: `${size.h}px`,
        zIndex: zIndex ?? 50,
        display: minimized ? "none" : undefined,
      }}
    >
      <div class="xp-titlebar" onMouseDown={startDrag}>
        <span class="xp-title">{title}</span>
        {/* Presses on the buttons must not start a drag or count towards a title bar double-click.
            (The window's own handler still runs first and brings the window to the front.) */}
        <div class="xp-controls" onMouseDown={(e) => e.stopPropagation()}>
          <button class="xp-ctl xp-min" aria-label="Minimize" title="Minimize" onClick={onMinimize}>
            <span aria-hidden="true" />
          </button>
          <button
            class={`xp-ctl xp-max ${maximized ? "is-restore" : ""}`}
            aria-label={maximized ? "Restore" : "Maximize"}
            title={maximized ? "Restore" : "Maximize"}
            onClick={() => setMaximized((m) => !m)}
          >
            <span aria-hidden="true" />
          </button>
          <button class="xp-ctl xp-close" aria-label="Close" title="Close" onClick={onClose}>
            ×
          </button>
        </div>
      </div>

      <div class={`xp-content ${contentClass ?? ""}`}>{children}</div>
      <div class="resize-edge is-left" onMouseDown={(e) => startResize(e, "left")} />
      <div class="resize-edge is-right" onMouseDown={(e) => startResize(e, "right")} />
      <div class="resize-edge is-top" onMouseDown={(e) => startResize(e, "top")} />
      <div class="resize-edge is-bottom" onMouseDown={(e) => startResize(e, "bottom")} />
      <div class="resize-handle" onMouseDown={(e) => startResize(e, "corner")} />
    </div>
  );
}

export function App() {
  const [time, setTime] = useState(new Date());
  const [openWindows, setOpenWindows] = useState<WindowData[]>([]);
  const [showHelp, setShowHelp] = useState(true);
  const [wallpaperId, setWallpaperId] = useState(getSavedWallpaper);
  const [startOpen, setStartOpen] = useState(false);
  const wallpaper = WALLPAPERS.find((w) => w.id === wallpaperId) ?? WALLPAPERS[0];

  function chooseWallpaper(id: string) {
    setWallpaperId(id);
    try {
      localStorage.setItem(WALLPAPER_KEY, id);
    } catch {
      // Not saved; the choice still holds for this visit.
    }
  }

  useEffect(() => {
    if (!startOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setStartOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [startOpen]);
  const isMobile = useIsMobile();
  const [uiScale, setUiScale] = useState(getUiScale);

  // Icons and the taskbar read their size from --ui-scale (see app.css).
  useEffect(() => {
    const handler = () => setUiScale(getUiScale());
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  useEffect(() => {
    document.documentElement.style.setProperty("--ui-scale", String(uiScale));
  }, [uiScale]);

  const [icons, setIcons] = useState<IconData[]>([
    { id: "folder", img: folderIcon, label: "projects", x: 0, y: 0 },
    { id: "about", img: ieIcon, label: "about me", x: 0, y: 0 },
    { id: "notepad", img: notepadIcon, label: "resume", x: 0, y: 0 },
    { id: "contact", img: contact, label: "contact info", x: 0, y: 0 },
    { id: "games", img: games, label: "games", x: 0, y: 0 }, 
    { id: "music", img: music, label: "music", x: 0, y: 0},
    { id: "clubs", img: faxIcon, label: "clubs", x: 0, y: 0 },
    { id: "jobs", img: jobIcon, label: "jobs", x: 0, y: 0 },
  ]);

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  // Lays the icons out once, then keeps them on screen and clear of each other as the
  // viewport changes (a phone rotating, a browser toolbar sliding away, a window resize).
  useEffect(() => {
    let grid = getIconGrid(getUiScale());
    setIcons((prev) => placeIcons(prev, grid));

    const handler = () => {
      const from = grid;
      const to = getIconGrid(getUiScale());
      grid = to;
      setIcons((prev) => (from.mobile !== to.mobile ? placeIcons(prev, to) : refitIcons(prev, from, to)));
    };
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  function moveIcon(id: string, rawX: number, rawY: number) {
    const grid = getIconGrid(uiScale);
    const nextX = clamp(grid.pad + snap(rawX - grid.pad, grid.gx), grid.pad, grid.lastX);
    const nextY = clamp(grid.pad + snap(rawY - grid.pad, grid.gy), grid.pad, grid.lastY);

    const occupied = icons.some(
      (icon) => icon.id !== id && icon.x === nextX && icon.y === nextY
    );

    if (occupied) return;

    setIcons((prev) =>
      prev.map((icon) =>
        icon.id === id ? { ...icon, x: nextX, y: nextY } : icon
      )
    );
  }

  function bringToFront(id: string) {
    setOpenWindows((prev) => {
      const existing = prev.find((w) => w.id === id);
      if (!existing) return prev;
      return [...prev.filter((w) => w.id !== id), existing];
    });
  }

  function openWindow(id: string) {
    const icon = icons.find((icon) => icon.id === id);
    if (!icon) return;

    setOpenWindows((prev) => {
      const existing = prev.find((w) => w.id === id);
      if (existing) {
        // Already open: bring it to the front, and back on screen if it was minimized.
        return [...prev.filter((w) => w.id !== id), { ...existing, minimized: false }];
      }
      // The title bar always reads the same as the desktop icon that opened the window.
      return [...prev, { id, title: icon.label }];
    });
  }

  /** The window in front of the others, if any is on screen. */
  const activeWindowId = openWindows.filter((w) => !w.minimized).at(-1)?.id;

  function minimizeWindow(id: string) {
    setOpenWindows((prev) => prev.map((w) => (w.id === id ? { ...w, minimized: true } : w)));
  }

  function closeWindow(id: string) {
    setOpenWindows((prev) => prev.filter((w) => w.id !== id));
  }

  function getWindowContent(id: string) {
    const folder = FOLDERS.find((f) => f.id === id);
    if (folder) {
      return <ExplorerFolder key={folder.id} folder={folder} openWindow={openWindow} />;
    }

    if (id === "about") {
      const nav: { label: string; window: string }[] = [
        { label: "Home", window: "about" },
        { label: "Projects", window: "folder" },
        { label: "Resume", window: "notepad" },
        { label: "Music", window: "music" },
        { label: "Games", window: "games" },
        { label: "Contact", window: "contact" },
      ];
      const contactLinks: { label: string; window: string }[] = [
        { label: "Send Message", window: "contact" },
        { label: "View Resume", window: "notepad" },
        { label: "See Projects", window: "folder" },
        { label: "Hear My Music", window: "music" },
      ];
      const topGames = [
        { title: "Baldur's Gate 3", cover: bg3 },
        { title: "Elden Ring", cover: eldenRing },
        { title: "Counter-Strike 2", cover: cs2 },
        { title: "Stardew Valley", cover: stardewValley },
        { title: "Balatro", cover: balatro },
      ];
      return (
        <>
          {/* A mid-2000s social profile page, under Rakshaa's own handle. */}
          <div class="sp-top">
            <span class="sp-logo">
              SpaceRock<span>'s Space</span>
            </span>
            <nav class="sp-nav">
              {nav.map((n, i) => (
                <span key={n.label}>
                  {i > 0 && " | "}
                  <button type="button" onClick={() => openWindow(n.window)}>
                    {n.label}
                  </button>
                </span>
              ))}
            </nav>
          </div>

          <div class="sp-page">
            <div class="sp-left">
              <h2 class="sp-name">Rakshaa</h2>
              <div class="sp-intro">
                <div class="sp-photo" aria-label="No photo">
                  <svg viewBox="0 0 64 64" aria-hidden="true">
                    <circle cx="32" cy="23" r="12" />
                    <path d="M8 62c0-14 11-22 24-22s24 8 24 22z" />
                  </svg>
                </div>
                <div class="sp-intro-text">
                  <p>"building things :)"</p>
                  <p>
                    Waterloo,
                    <br />
                    Ontario
                    <br />
                    Canada
                  </p>
                  <p class="sp-online">
                    <span class="sp-online-dot" /> Online Now!
                  </p>
                </div>
              </div>
              <p class="sp-mood">
                <b>Mood:</b> creative 🎶
              </p>

              <div class="sp-box">
                <h3 class="sp-box-title">Contacting Rakshaa</h3>
                <div class="sp-contact-grid">
                  {contactLinks.map((c) => (
                    <button key={c.label} type="button" onClick={() => openWindow(c.window)}>
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div class="sp-box">
                <h3 class="sp-box-title">Rakshaa's Details</h3>
                <table class="sp-table">
                  <tbody>
                    <tr>
                      <th>Status:</th>
                      <td>Student</td>
                    </tr>
                    <tr>
                      <th>Studying:</th>
                      <td>BBA (Laurier) + Computer Science (Waterloo)</td>
                    </tr>
                    <tr>
                      <th>Instruments:</th>
                      <td>Piano, guitar, saxophone (alto, tenor &amp; soprano), trombone</td>
                    </tr>
                    <tr>
                      <th>Ensembles:</th>
                      <td>Jazz Band, Vocal Jazz Band, Senior Wind Ensemble &amp; Choir (high school)</td>
                    </tr>
                    <tr>
                      <th>Clubs:</th>
                      <td>Alpha Dogs Robotics, UW Marvel Rivals, Stats Club</td>
                    </tr>
                    <tr>
                      <th>Side quest:</th>
                      <td>Dungeon Master for friends</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div class="sp-right">
              <div class="sp-box">
                <h3 class="sp-box-title">About me:</h3>
                <div class="sp-blurb">
                  <p>
                    I’m a BBA + Computer Science student passionate about building useful, creative, and data-driven tools. My experience spans cloud FinOps, audit, and
                    software development, including work on budgeting platforms, AI chatbots, and cost-optimization projects. I like combining business thinking with
                    technical problem-solving to make systems cleaner, smarter, and easier to use.
                  </p>
                  <p>
                    Video games are what inspired me to pursue computer science in the first place! I also love music (consistently over 100,000 minutes on Spotify every
                    year lol), and I'm currently learning how to garden.
                  </p>
                  <p>
                    This portfolio is a playful way to share my projects and experience. Feel free to explore the icons, open the windows, and check out my resume and
                    contact info. I’m always excited to connect with new people, so don’t hesitate to reach out!
                  </p>
                </div>
              </div>

              <div class="sp-box">
                <h3 class="sp-box-title">Rakshaa's Timeline</h3>
                <p class="sp-time-key">
                  <span class="sp-time-dot is-job" /> Job
                  <span class="sp-time-dot is-club" /> Club
                </p>
                <ol class="sp-time">
                  {TIMELINE.map((t) => (
                    <li key={t.title + t.dates} class={`is-${t.kind}`}>
                      <button
                        type="button"
                        title={`Open ${t.kind === "job" ? "jobs" : "clubs"}`}
                        onClick={() => openWindow(t.kind === "job" ? "jobs" : "clubs")}
                      >
                        <span class="sp-time-dates">{t.dates}</span>
                        <b>{t.title}</b>
                        <span>{t.org}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>

              <div class="sp-box">
                <h3 class="sp-box-title">Rakshaa's Interests</h3>
                <table class="sp-table">
                  <tbody>
                    <tr>
                      <th>General:</th>
                      <td>Video games, music, gardening, D&amp;D</td>
                    </tr>
                    <tr>
                      <th>Music:</th>
                      <td>Jazz, collecting vinyl, a little of everything</td>
                    </tr>
                    <tr>
                      <th>Games:</th>
                      <td>Baldur's Gate 3, Pokémon Pokopia, Counter-Strike, Elden Ring</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div class="sp-box">
                <h3 class="sp-box-title">Rakshaa's Top {topGames.length}</h3>
                <ul class="sp-top-grid">
                  {topGames.map((g) => (
                    <li key={g.title}>
                      <button type="button" onClick={() => openWindow("games")} title={g.title}>
                        <img src={g.cover} alt="" loading="lazy" />
                        <span>{g.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </>
      );
    }

    if (id === "notepad") {
      return <WordResume />;
    }

    if (id === "contact") {
      return (
        <>
          {/* Windows 98 Address Book contact card. The tabs other than Summary are decorative. */}
          <div class="card-tabs" aria-hidden="true">
            {CARD_TABS.map((t, i) => (
              <span key={t} class={`card-tab ${i === 0 ? "is-active" : ""}`}>
                {t}
              </span>
            ))}
          </div>
          <div class="card-panel">
            <div class="card-head">
              <span class="card-photo">
                <img src={contact} alt="" />
              </span>
              <div>
                <h2 class="card-name">Rakshaa Jeyarajah</h2>
                <p class="card-aka">a.k.a. SpaceRock</p>
                <p class="card-role">Computer Science &amp; Business student · Waterloo, ON</p>
              </div>
            </div>

            <div class="card-group">
              <p class="card-group-title">Summary of information about this contact</p>
              <dl class="card-fields">
                {CONTACT_FIELDS.map((f) => (
                  <div class="card-field" key={f.label}>
                    <dt>{f.label}:</dt>
                    <dd class="card-box">
                      {f.href ? (
                        <a href={f.href} target="_blank" rel="noopener noreferrer">
                          {f.value}
                        </a>
                      ) : (
                        f.value
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div class="card-actions">
              <a class="xp-button card-button" href="mailto:rakshaajeyarajah@gmail.com">
                <u>S</u>end Mail
              </a>
              <a class="xp-button card-button" href="https://www.linkedin.com/in/rakshaa-jeyarajah-880427250/" target="_blank" rel="noopener noreferrer">
                <u>C</u>onnect
              </a>
            </div>
          </div>
        </>
      );
    }

    if (id === "music") {
      const [music, setMusic] = useState<{ songs: MyRecord[]; albums: MyRecord[] } | null>(null);
      const [loadFailed, setLoadFailed] = useState(false);
      const [musicKind, setMusicKind] = useState<MusicKind>("songs");

      useEffect(() => {
        // Served by src/server/spotify.ts (dev server locally, a Pages Function in production),
        // which holds the Spotify credentials; both lists come back already in ranked order.
        fetch("/api/spotify/top")
          .then((response) => {
            if (!response.ok) {
              throw new Error(`Top tracks request failed (${response.status})`);
            }
            return response.json();
          })
          .then((data: { tracks: MyRecord[]; albums: MyRecord[] }) => {
            if (!data.tracks?.length) throw new Error("Spotify returned no top tracks");
            setMusic({ songs: data.tracks, albums: data.albums ?? [] });
          })
          .catch((error) => {
            console.error("Error fetching Spotify top tracks:", error);
            setLoadFailed(true);
          });
      }, []);

      // Keyed by tab so switching lists starts the player again from the first entry.
      return (
        <VinylPlayer
          key={musicKind}
          kind={musicKind}
          onKind={setMusicKind}
          records={music?.[musicKind] ?? []}
          status={loadFailed ? "error" : music ? "ready" : "loading"}
        />
      );
    }

    if (id === "games") {
      return <SteamLibrary />;
    }

    if (id === "clubs") {
      return <ClubsNotebook />;
    }

    return <p>Empty window</p>;
  }

  return (
    <main class="page">
      <div class={`desktop ${wallpaper.dark ? "is-dark" : ""}`} style={{ background: wallpaper.background }}>
        {icons.map((icon) => (
          <DraggableIcon
            key={icon.id}
            id={icon.id}
            img={icon.img}
            label={icon.label}
            x={icon.x}
            y={icon.y}
            onMove={moveIcon}
            onClick={() => openWindow(icon.id)}
          />
        ))}

        {openWindows.map((win, index) => (
          <XPWindow
            key={win.id}
            title={win.title}
            onClose={() => closeWindow(win.id)}
            onMinimize={() => minimizeWindow(win.id)}
            minimized={win.minimized}
            onFocus={() => bringToFront(win.id)}
            zIndex={100 + index}
            contentClass={WINDOW_CONTENT_CLASS[win.id]}
          >
            {getWindowContent(win.id)}
          </XPWindow>
        ))}
      </div>

      {showHelp ? (
        <div id="help" class="help-overlay" onClick={() => setShowHelp(false)}>
          <div class="help-popup" onClick={(e) => e.stopPropagation()}>
            <div class="help-header">
              <h2>Welcome Rakshaa's Dev Portfolio!</h2>
              <button class="help-close" onClick={() => setShowHelp(false)}>
                ×
              </button>
            </div>

            <div class="help-body">
              <p>Use the icons on the desktop to open windows.</p>
              {isMobile ? (
                <ul>
                  <li>Tap an icon to open its window</li>
                  <li>Minimize or close a window to get back to the desktop</li>
                  <li>Open windows show on the taskbar at the bottom; tap one to bring it back</li>
                  <li>Tap My Portfolio to change the background</li>
                </ul>
              ) : (
                <ul>
                  <li>Drag icons to move them around the desktop</li>
                  <li>Click an icon to open its window</li>
                  <li>Drag a window by its title bar, and resize it from any edge</li>
                  <li>Open windows show on the taskbar; click one to bring it back or minimize it</li>
                  <li>Click My Portfolio to change the background</li>
                </ul>
              )}
              <HelpDemo mobile={isMobile} />
              <p>Click the close button or anywhere outside this box to dismiss.</p>
            </div>
          </div>
        </div>
      ) : null}

      {startOpen ? (
        <>
          <div class="start-backdrop" onClick={() => setStartOpen(false)} />
          <div class="start-menu" role="menu" aria-label="Background">
            <div class="start-menu-head">Background</div>
            {WALLPAPERS.map((w) => (
              <button
                key={w.id}
                class={`start-menu-item ${w.id === wallpaper.id ? "is-current" : ""}`}
                role="menuitemradio"
                aria-checked={w.id === wallpaper.id}
                onClick={() => chooseWallpaper(w.id)}
              >
                <span class="start-menu-swatch" style={{ background: w.background }} />
                <span class="start-menu-name">{w.name}</span>
                <span class="start-menu-check" aria-hidden="true">{w.id === wallpaper.id ? "✓" : ""}</span>
              </button>
            ))}
          </div>
        </>
      ) : null}

      <div class="taskbar">
        <button
          class={`start-button ${startOpen ? "is-open" : ""}`}
          aria-haspopup="menu"
          aria-expanded={startOpen}
          title="Change the background"
          onClick={() => setStartOpen((open) => !open)}
        >
          <span class="start-icon"></span>
          My Portfolio
        </button>

        <div class="taskbar-tasks">
          {/* One button per open window, in the same order as the desktop icons so they don't
              shuffle as windows come to the front. The front window's button looks pressed:
              clicking it minimizes the window, clicking any other brings that window forward
              (and back on screen if it was minimized). */}
          {icons
            .filter((icon) => openWindows.some((w) => w.id === icon.id))
            .map((icon) => {
              const active = icon.id === activeWindowId;
              return (
                <button
                  class={`task-button ${active ? "is-active" : ""}`}
                  key={icon.id}
                  aria-label={icon.label}
                  aria-pressed={active}
                  title={icon.label}
                  onClick={() => (active ? minimizeWindow(icon.id) : openWindow(icon.id))}
                >
                  <span>
                    <img src={icon.img} class="icon" alt="" />
                  </span>
                  <span class="task-label">{icon.label}</span>
                </button>
              );
            })}
        </div>

        <div class="taskbar-spacer" />

        <div class="clock">
          {time.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </div>
      </div>

      <div class="static" />
      <div class="scanlines" />
    </main>
  );
}