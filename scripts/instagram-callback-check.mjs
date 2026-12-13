import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";

const envPath = resolve(process.cwd(), process.env.YINSTATOP_ENV_FILE || ".env.staging");
const fileEnv = existsSync(envPath) ? dotenv.parse(readFileSync(envPath)) : {};
const appUrl = fileEnv.APP_URL;
if (!appUrl) {
  console.error("APP_URL is missing; set it to the actual HTTPS tunnel origin first.");
  process.exit(1);
}

let origin;
try { origin = new URL(appUrl); } catch {
  console.error("APP_URL is not a valid URL.");
  process.exit(1);
}
if (origin.protocol !== "https:" && origin.hostname !== "localhost") {
  console.error("APP_URL must use HTTPS (localhost is allowed for local checks).");
  process.exit(1);
}

const paths = ["/api/auth/instagram/callback", "/api/instagram/deauthorize", "/api/instagram/data-deletion"];
let failed = false;
for (const path of paths) {
  const url = new URL(path, origin);
  try {
    // Meta's user agent avoids ngrok's browser interstitial; no auth header or cookie is sent.
    const response = await fetch(url, { method: "GET", headers: { "User-Agent": "facebookexternalua/1.1" }, redirect: "manual", signal: AbortSignal.timeout(8000) });
    // A GET to the OAuth callback without code/state normally redirects with
    // an OAuth error; deletion callbacks are POST-only and should return 405.
    // A 404 means the route is not reaching this application, while 401/403
    // means the callback is incorrectly behind the staging access gate.
    let redirectSafe = true;
    const location = response.headers.get("location");
    if (location) {
      try { redirectSafe = new URL(location, url).origin === origin.origin; }
      catch { redirectSafe = false; }
    }
    const routeStatusExpected = path === "/api/auth/instagram/callback"
      ? response.status >= 200 && response.status < 400
      : (response.status >= 200 && response.status < 400) || response.status === 405;
    const expected = routeStatusExpected && redirectSafe;
    console.log(`${expected ? "[reachable]" : "[error]"} ${url.origin}${path} returned HTTP ${response.status}`);
    if (!expected) failed = true;
  } catch {
    console.log(`[unreachable] ${url.origin}${path}`);
    failed = true;
  }
}

// Reachability probe only: deliberately use a non-secret invalid token. A 403
// confirms the exact public webhook route handled the request without Basic Auth.
try {
  const url = new URL("/api/instagram/webhook?hub.mode=subscribe&hub.verify_token=invalid-preflight-token&hub.challenge=1", origin);
  const response = await fetch(url, { headers: { "User-Agent": "facebookexternalua/1.1" }, redirect: "manual", signal: AbortSignal.timeout(8000) });
  const expected = response.status === 403;
  console.log(`${expected ? "[reachable]" : "[error]"} ${url.origin}/api/instagram/webhook returned HTTP ${response.status} for an invalid-token probe`);
  if (!expected) failed = true;
} catch {
  console.log(`[unreachable] ${origin.origin}/api/instagram/webhook`);
  failed = true;
}
process.exitCode = failed ? 1 : 0;
