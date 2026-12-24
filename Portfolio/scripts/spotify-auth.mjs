// One-time setup: gets a Spotify refresh token for the music window and saves it to .env.
//
//   1. Put SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env (see .env.example).
//   2. In the Spotify app's settings, add this Redirect URI: http://127.0.0.1:8888/callback
//   3. Run: node scripts/spotify-auth.mjs
//   4. Log in and approve in the browser tab that opens.
//
// The token lets the site read your top tracks (scope user-top-read) and nothing else.

import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const ENV_PATH = fileURLToPath(new URL("../.env", import.meta.url));
const PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;

let envText = "";
try {
  envText = readFileSync(ENV_PATH, "utf8");
} catch {
  console.error("No .env file found. Copy .env.example to .env and fill in the Spotify values first.");
  process.exit(1);
}
const read = (name) => envText.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1].trim();
const clientId = read("SPOTIFY_CLIENT_ID");
const clientSecret = read("SPOTIFY_CLIENT_SECRET");
if (!clientId || !clientSecret) {
  console.error("Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env first.");
  process.exit(1);
}

const state = randomBytes(12).toString("hex");
const authUrl =
  "https://accounts.spotify.com/authorize?" +
  new URLSearchParams({ client_id: clientId, response_type: "code", redirect_uri: REDIRECT_URI, scope: "user-top-read", state });

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", REDIRECT_URI);
  if (url.pathname !== "/callback") {
    res.writeHead(404).end();
    return;
  }
  const finish = (ok, message) => {
    res.writeHead(ok ? 200 : 400, { "Content-Type": "text/plain; charset=utf-8" }).end(message);
    console[ok ? "log" : "error"](message);
    server.close();
    process.exitCode = ok ? 0 : 1;
  };
  if (url.searchParams.get("state") !== state) return finish(false, "State mismatch; run the script again.");
  const code = url.searchParams.get("code");
  if (!code) return finish(false, `Spotify returned an error: ${url.searchParams.get("error") ?? "no code"}`);

  const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI }),
  });
  const body = await tokenRes.json().catch(() => ({}));
  if (!tokenRes.ok || !body.refresh_token) {
    return finish(false, `Token exchange failed (${tokenRes.status}): ${body.error_description ?? body.error ?? "no refresh token returned"}`);
  }

  const line = `SPOTIFY_REFRESH_TOKEN=${body.refresh_token}`;
  const next = /^SPOTIFY_REFRESH_TOKEN=.*$/m.test(envText)
    ? envText.replace(/^SPOTIFY_REFRESH_TOKEN=.*$/m, line)
    : `${envText.replace(/\s*$/, "")}\n${line}\n`;
  writeFileSync(ENV_PATH, next);
  finish(true, "Done: SPOTIFY_REFRESH_TOKEN saved to .env. You can close this tab.");
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Opening Spotify to approve access. If no tab opens, visit:\n${authUrl}\n`);
  const opener = process.platform === "win32" ? ["cmd", ["/c", "start", "", authUrl.replace(/&/g, "^&")]] : process.platform === "darwin" ? ["open", [authUrl]] : ["xdg-open", [authUrl]];
  spawn(opener[0], opener[1], { stdio: "ignore", detached: true }).on("error", () => {});
});
