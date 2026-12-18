import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import dotenv from "dotenv";
import pg from "pg";
import { redactSensitiveUrlParams } from "./redact-sensitive-url-params.mjs";

const { Client } = pg;
const expectedOrigin = "https://freehand-detergent-hydroxide.ngrok-free.dev";
const expectedBranch = "br-red-lab-b4j75q4y";
const port = Number(process.env.STAGING_PORT || 3000);
const localOnly = process.argv.includes("--local-only");
const readEnv = (file) => dotenv.parse(readFileSync(resolve(file)));

function fail(message) {
  console.error(`[staging blocked] ${message}`);
  process.exit(1);
}

function isPortFree(targetPort) {
  return new Promise((resolvePromise) => {
    const server = net.createServer();
    server.once("error", () => resolvePromise(false));
    server.listen(targetPort, "127.0.0.1", () => server.close(() => resolvePromise(true)));
  });
}

function stagingBasicAuth(staging) {
  return `Basic ${Buffer.from(`${staging.STAGING_ACCESS_USERNAME}:${staging.STAGING_ACCESS_PASSWORD}`, "utf8").toString("base64")}`;
}

async function waitForStatus(url, options, expectedStatus, attempts = 24) {
  let lastStatus = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const response = await fetch(url, { ...options, signal: AbortSignal.timeout(3000) }).catch(() => null);
    if (response) {
      lastStatus = response.status;
      if (response.status === expectedStatus) return { response, lastStatus };
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 750));
  }
  return { response: null, lastStatus };
}

const staging = readEnv(".env.staging");
const production = readEnv(".env");
if (!staging.DATABASE_URL || !production.DATABASE_URL || !staging.BACKUP_DATABASE_URL || !staging.RESTORE_DATABASE_URL) {
  fail("all four isolated database configurations must be present");
}

const parseDb = (value, label) => {
  try {
    const url = new URL(value);
    return { label, host: url.hostname.toLowerCase(), database: decodeURIComponent(url.pathname.slice(1)) };
  } catch {
    fail(`${label} database URL is invalid`);
  }
};
const targets = [
  parseDb(production.DATABASE_URL, "production"),
  parseDb(staging.BACKUP_DATABASE_URL, "backup"),
  parseDb(staging.DATABASE_URL, "staging"),
  parseDb(staging.RESTORE_DATABASE_URL, "restore-test"),
];
if (new Set(targets.map(({ host }) => host)).size !== targets.length) fail("database endpoints are not isolated");
if (targets[2].database !== "neondb" || targets[3].database !== "restore_test_empty") fail("staging or restore database name is unexpected");

const db = new Client({ connectionString: staging.DATABASE_URL, connectionTimeoutMillis: 8000, ssl: { rejectUnauthorized: true } });
try {
  await db.connect();
  const { rows } = await db.query("select current_database() as database, current_setting('neon.branch_id', true) as branch_id");
  if (rows[0]?.database !== "neondb" || rows[0]?.branch_id !== expectedBranch) fail("read-only database identity check did not identify instagram-staging");
  console.log(`[ok] staging database identity confirmed: ${rows[0].branch_id} / ${rows[0].database}`);
} catch (error) {
  if (error?.message?.startsWith("[staging blocked]")) throw error;
  fail("could not verify staging database identity; no application was started");
} finally {
  await db.end().catch(() => {});
}

if (staging.APP_URL !== expectedOrigin || staging.INSTAGRAM_REDIRECT_URI !== `${expectedOrigin}/api/auth/instagram/callback`) {
  fail("APP_URL or OAuth callback does not match the configured ngrok origin");
}
if (staging.YINSTATOP_STAGING_MODE !== "1" || staging.INSTAGRAM_AUTH_PROVIDER !== "meta_unified") fail("staging mode or Unified Login provider is not enabled");
for (const key of ["AUTH_SECRET", "META_APP_ID", "META_APP_SECRET", "META_CONFIG_ID", "META_API_VERSION", "INSTAGRAM_TOKEN_ENCRYPTION_KEY", "INSTAGRAM_WEBHOOK_VERIFY_TOKEN", "STAGING_EMAIL_ALLOWLIST", "STAGING_ACCESS_USERNAME", "STAGING_ACCESS_PASSWORD"]) {
  if (!staging[key]?.trim()) fail(`required staging setting ${key} is missing`);
}
if (!/^[a-f\d]{64}$/i.test(staging.INSTAGRAM_WEBHOOK_VERIFY_TOKEN)) fail("Instagram webhook verification token must be 32 random bytes encoded as 64 hexadecimal characters");
if (staging.INSTAGRAM_SYNC_SECRET?.trim()) fail("scheduled synchronization must remain disabled");
if (staging.AUTH_FROM_EMAIL !== "onboarding@resend.dev") fail("staging sender must remain the approved Resend test sender");

if (!localOnly) {
  const configuredInspectPort = staging.NGROK_INSPECT_PORT?.trim();
  const inspectPorts = configuredInspectPort ? [Number(configuredInspectPort)] : [4040, 4041];
  if (inspectPorts.some((candidate) => !Number.isInteger(candidate) || candidate < 1024 || candidate > 65535)) {
    fail("NGROK_INSPECT_PORT must be a valid local TCP port");
  }
  let tunnel = null;
  let inspectionPort = null;
  for (const candidatePort of inspectPorts) {
    try {
      // Only query loopback. A configured alternate port cannot redirect inspection to a remote host.
      const response = await fetch(`http://127.0.0.1:${candidatePort}/api/tunnels`, { signal: AbortSignal.timeout(2500) });
      if (!response.ok) continue;
      const payload = await response.json();
      if (!Array.isArray(payload?.tunnels)) continue;
      const match = payload.tunnels.find((item) => item.proto === "https" && item.public_url === expectedOrigin);
      if (match) { tunnel = match; inspectionPort = candidatePort; break; }
    } catch {
      // Try the next supported local inspection endpoint; report one safe failure below.
    }
  }
  if (!tunnel) fail(`the expected HTTPS ngrok tunnel is not active on local inspection port(s) ${inspectPorts.join(", ")}`);
  let target;
  try { target = new URL(tunnel.config.addr.includes("://") ? tunnel.config.addr : `http://${tunnel.config.addr}`); } catch { fail("ngrok target is invalid"); }
  if (!["localhost", "127.0.0.1"].includes(target.hostname) || Number(target.port || 80) !== port) fail("ngrok is not forwarding to the selected local staging port");
}
if (!(await isPortFree(port))) fail(`port ${port} is occupied; refusing to attach the tunnel to an unknown server`);

const childEnv = { ...process.env };
// Prevent Next.js dotenv loading from restoring production values omitted from .env.staging.
for (const name of Object.keys(production)) if (!(name in staging)) childEnv[name] = "";
Object.assign(childEnv, staging, {
  DATABASE_URL: staging.DATABASE_URL,
  BACKUP_DATABASE_URL: "",
  RESTORE_DATABASE_URL: "",
  APP_URL: staging.APP_URL,
  EMAIL_PROVIDER: "resend",
  BREVO_API_KEY: "",
  INSTAGRAM_SYNC_SECRET: "",
  YINSTATOP_STAGING_MODE: "1",
  YINSTATOP_LOCAL_ONLY: localOnly ? "1" : "",
  NODE_ENV: "development",
});
for (const name of Object.keys(childEnv)) {
  if (/STRIPE|PAYMENT|BILLING|PUSH|NOTIFICATION|WEBHOOK/i.test(name) && !(name in staging)) childEnv[name] = "";
}

console.log(localOnly
  ? `[ok] local-only mode: verified staging database and environment; no tunnel or public-origin requests will be made; Next.js binds only to 127.0.0.1:${port}`
  : `[ok] verified HTTPS tunnel via inspection port ${inspectionPort} forwards to an empty local port ${port}`);
console.log("[ok] staging-only environment loaded; production fallback and scheduled synchronization disabled");
if (localOnly) console.log("[ok] loopback-only CSRF/cookie allowance enabled; canonical public APP_URL and Meta callback are preserved; Instagram OAuth initiation is disabled");
console.log("[ok] whole-site Basic Auth is enabled; signed Meta deletion callbacks and privacy pages remain reachable");
console.log("Starting Next.js staging server. Staging Basic Auth credentials are stored only in ignored .env.staging.");

const nextBin = resolve("node_modules/next/dist/bin/next");
const child = spawn(process.execPath, [nextBin, "dev", "--hostname", "127.0.0.1", "--port", String(port)], { stdio: ["inherit", "pipe", "pipe"], env: childEnv });
// Next.js development logs include full request URLs. Redact verification tokens
// before forwarding output so Meta's GET challenge never writes secrets to disk/terminal.
function forwardRedacted(stream, destination) {
  let pending = "";
  const redact = redactSensitiveUrlParams;
  stream.setEncoding("utf8");
  stream.on("data", (chunk) => {
    pending += chunk;
    const lines = pending.split(/(?<=\n)/);
    pending = lines.pop() ?? "";
    for (const line of lines) destination.write(redact(line));
  });
  stream.on("end", () => {
    if (pending) destination.write(redact(pending));
  });
}
forwardRedacted(child.stdout, process.stdout);
forwardRedacted(child.stderr, process.stderr);
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code) => { process.exitCode = code ?? 1; });

let localStatus = null;
for (let attempt = 0; attempt < 60; attempt += 1) {
  if (child.exitCode !== null) fail("Next.js exited before becoming ready");
  const response = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(1000) }).catch(() => null);
  if (response && response.status < 500) { localStatus = response.status; break; }
  await new Promise((resolvePromise) => setTimeout(resolvePromise, 500));
}
if (localStatus === null) {
  child.kill();
  fail("staging Next.js did not become ready on the verified local port");
}
if (localStatus !== 401) {
  child.kill();
  fail(`staging Basic Auth did not protect the local homepage (expected HTTP 401, received ${localStatus})`);
}
const authHeader = stagingBasicAuth(staging);
const localAuthorized = await waitForStatus(`http://127.0.0.1:${port}/`, {
  headers: { Authorization: authHeader }, redirect: "manual", signal: AbortSignal.timeout(5000),
}, 200);
if (!localAuthorized.response) {
  child.kill();
  fail(`authorized local homepage check failed (expected HTTP 200, received ${localAuthorized.lastStatus ?? "no response"})`);
}
console.log("[ok] local homepage requires Basic Auth (401 unauthenticated, 200 authorized)");

if (!localOnly) {
  const publicUnauthenticated = await waitForStatus(expectedOrigin, {
    method: "GET", headers: { "User-Agent": "Yinstatop-staging-preflight/1.0" }, redirect: "manual", signal: AbortSignal.timeout(8000),
  }, 401);
  if (!publicUnauthenticated.response) {
    child.kill();
    fail(`public homepage Basic Auth check failed (expected HTTP 401, received ${publicUnauthenticated.lastStatus ?? "no response"})`);
  }
  const publicAuthorized = await waitForStatus(expectedOrigin, {
    method: "GET", headers: { Authorization: authHeader, "User-Agent": "Yinstatop-staging-preflight/1.0" },
    redirect: "manual", signal: AbortSignal.timeout(8000),
  }, 200);
  if (!publicAuthorized.response) {
    child.kill();
    fail(`public HTTPS homepage check failed (expected HTTP 200, received ${publicAuthorized.lastStatus ?? "no response"})`);
  }
  const publicBody = await publicAuthorized.response.text().catch(() => "");
  if (/ERR_NGROK_6024|Visit Site/i.test(publicBody)) {
    console.warn("[warning] HTTPS request reached ngrok's browser interstitial; open the URL in Chrome and choose Visit Site before browser verification");
  } else {
    console.log("[ok] public HTTPS homepage requires Basic Auth and returns HTTP 200 with staging credentials");
  }
}
