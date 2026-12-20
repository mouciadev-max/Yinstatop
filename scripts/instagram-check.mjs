import { readFileSync, existsSync } from "node:fs";
import { basename, resolve } from "node:path";
import dotenv from "dotenv";

// This command is a staging preflight. Never implicitly fall back to .env,
// which may contain production credentials. A non-staging file requires an
// explicit YINSTATOP_ENV_FILE selection.
const envPath = resolve(process.cwd(), process.env.YINSTATOP_ENV_FILE || ".env.staging");
const fileEnv = existsSync(envPath) ? dotenv.parse(readFileSync(envPath)) : {};
const value = (name) => fileEnv[name] ?? "";
const provider = (value("INSTAGRAM_AUTH_PROVIDER") || "instagram_login").trim().toLowerCase();
const providerVars = provider === "meta_unified"
  ? ["META_APP_ID", "META_APP_SECRET", "META_CONFIG_ID", "META_API_VERSION", "INSTAGRAM_WEBHOOK_VERIFY_TOKEN"]
  : ["INSTAGRAM_APP_ID", "INSTAGRAM_APP_SECRET", "INSTAGRAM_API_VERSION"];
const required = ["DATABASE_URL", "AUTH_SECRET", "APP_URL", "INSTAGRAM_REDIRECT_URI", "INSTAGRAM_TOKEN_ENCRYPTION_KEY", ...providerVars];
let failed = false;

console.log(`Instagram configuration check (${process.env.YINSTATOP_ENV_FILE || ".env.staging"}; values are never printed)`);
console.log(`[${provider === "meta_unified" || provider === "instagram_login" ? "ok" : "invalid"}] INSTAGRAM_AUTH_PROVIDER must be meta_unified or instagram_login`);
if (provider !== "meta_unified" && provider !== "instagram_login") failed = true;
for (const name of required) {
  const present = Boolean(value(name).trim());
  console.log(`${present ? "[ok]" : "[missing]"} ${name}`);
  if (!present) failed = true;
}

for (const name of provider === "meta_unified" ? ["META_APP_ID", "META_CONFIG_ID"] : ["INSTAGRAM_APP_ID"]) {
  const valid = /^\d+$/.test(value(name).trim());
  console.log(`${valid ? "[ok]" : "[invalid]"} ${name} must contain digits only`);
  if (!valid) failed = true;
}

const versionName = provider === "meta_unified" ? "META_API_VERSION" : "INSTAGRAM_API_VERSION";
const versionValid = /^v?\d+\.\d+$/.test(value(versionName).trim());
console.log(`${versionValid ? "[ok]" : "[invalid]"} ${versionName} must look like v27.0`);
if (!versionValid) failed = true;

const key = value("INSTAGRAM_TOKEN_ENCRYPTION_KEY");
let keyValid = false;
try { keyValid = Buffer.from(key, "base64").length === 32; } catch { /* reported below */ }
console.log(`${keyValid ? "[ok]" : "[invalid]"} INSTAGRAM_TOKEN_ENCRYPTION_KEY must decode to 32 bytes`);
if (!keyValid) failed = true;

if (provider === "meta_unified") {
  const webhookTokenValid = /^[a-f\d]{64}$/i.test(value("INSTAGRAM_WEBHOOK_VERIFY_TOKEN"));
  console.log(`${webhookTokenValid ? "[ok]" : "[invalid]"} INSTAGRAM_WEBHOOK_VERIFY_TOKEN must be 32 random bytes encoded as 64 hexadecimal characters`);
  if (!webhookTokenValid) failed = true;
}

const emailProvider = (value("EMAIL_PROVIDER") || "resend").trim().toLowerCase();
const emailVars = emailProvider === "brevo" ? ["BREVO_API_KEY", "BREVO_SENDER_EMAIL", "BREVO_SENDER_NAME"] : ["RESEND_API_KEY", "AUTH_FROM_EMAIL"];
console.log(`${["brevo", "resend"].includes(emailProvider) ? "[ok]" : "[invalid]"} EMAIL_PROVIDER`);
if (!["brevo", "resend"].includes(emailProvider)) failed = true;
for (const name of emailVars) {
  const present = Boolean(value(name).trim());
  console.log(`${present ? "[ok]" : "[missing for verified-email Creator onboarding]"} ${name}`);
}

const redirect = value("INSTAGRAM_REDIRECT_URI");
let redirectValid = false;
let redirectOrigin = "";
try {
  const parsed = new URL(redirect);
  redirectValid = (parsed.protocol === "https:" || parsed.hostname === "localhost") && parsed.pathname === "/api/auth/instagram/callback";
  redirectOrigin = parsed.origin;
} catch { /* reported below */ }
console.log(`${redirectValid ? "[ok]" : "[invalid]"} INSTAGRAM_REDIRECT_URI must end in /api/auth/instagram/callback and use HTTPS (localhost is allowed)`);
if (!redirectValid) failed = true;

if (basename(envPath) === ".env.vercel.beta" || value("VERCEL_ENV") === "preview") {
  const hostname = value("YINSTATOP_PREVIEW_HOSTNAME").trim().toLowerCase();
  if (hostname) {
    const hostnameValid = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(hostname) && hostname.length <= 253;
    const originMatches = value("APP_URL").replace(/\/$/, "") === `https://${hostname}`;
    const callbackMatches = value("INSTAGRAM_REDIRECT_URI") === `https://${hostname}/api/auth/instagram/callback`;
    console.log(`${hostnameValid && originMatches && callbackMatches ? "[ok]" : "[invalid]"} YINSTATOP_PREVIEW_HOSTNAME, APP_URL and INSTAGRAM_REDIRECT_URI must match`);
    if (!hostnameValid || !originMatches || !callbackMatches) failed = true;
  }
  const branchValid = /^br-[a-z0-9-]+$/.test(value("NEON_BETA_BRANCH_ID").trim());
  const projectValid = /^[a-z0-9-]+$/.test(value("NEON_BETA_PROJECT_ID").trim());
  console.log(`${branchValid ? "[ok]" : "[missing/invalid]"} NEON_BETA_BRANCH_ID Preview database identity`);
  console.log(`${projectValid ? "[ok]" : "[missing/invalid]"} NEON_BETA_PROJECT_ID Preview database identity`);
  if (!branchValid || !projectValid) failed = true;
}

const appUrl = value("APP_URL");
let appUrlValid = false;
try {
  const parsed = new URL(appUrl);
  appUrlValid = (parsed.protocol === "https:" || parsed.hostname === "localhost") && parsed.pathname === "/" && !parsed.search && !parsed.hash;
  if (redirectValid && appUrlValid && redirectOrigin !== parsed.origin) redirectValid = false;
} catch { /* reported below */ }
console.log(`${appUrlValid ? "[ok]" : "[invalid]"} APP_URL must be an HTTPS origin (localhost is allowed)`);
if (!appUrlValid) failed = true;
console.log(`${redirectValid ? "[ok]" : "[invalid]"} APP_URL origin must match INSTAGRAM_REDIRECT_URI`);
if (!redirectValid) failed = true;

const senderName = emailProvider === "brevo" ? "BREVO_SENDER_EMAIL" : "AUTH_FROM_EMAIL";
const sender = value(senderName).trim();
const senderAddress = sender.match(/<([^<>]+)>/)?.[1] ?? sender;
const senderValid = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(senderAddress);
console.log(`${sender ? senderValid ? "[ok]" : "[invalid]" : "[missing for verified-email Creator onboarding]"} ${senderName} sender syntax`);

if (value("YINSTATOP_STAGING_MODE") === "1") {
  const recipient = value("STAGING_EMAIL_ALLOWLIST").trim();
  const recipientValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient);
  console.log(`${recipientValid ? "[ok]" : "[missing/invalid]"} STAGING_EMAIL_ALLOWLIST single staging recipient`);
  if (!recipientValid) failed = true;
}

const syncSecretPresent = Boolean(value("INSTAGRAM_SYNC_SECRET").trim());
console.log(`${syncSecretPresent ? "[ok]" : "[disabled]"} INSTAGRAM_SYNC_SECRET scheduled endpoint authorization`);
if (provider === "meta_unified") console.log("[info] META_CONFIG_ID permissions are configured in Meta; the code flow does not request OAuth scope parameters because config_id defines them.");

process.exitCode = failed ? 1 : 0;
