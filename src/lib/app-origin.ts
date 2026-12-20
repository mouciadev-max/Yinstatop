const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
type AppOriginEnvironment = { APP_URL?: string; NODE_ENV?: string; YINSTATOP_STAGING_MODE?: string; YINSTATOP_LOCAL_ONLY?: string; [key: string]: string | undefined };

/** Administrator-assigned branch domain. Never infer this from request headers. */
function explicitPreviewOrigin(env: AppOriginEnvironment): URL | null {
  const hostname = env.YINSTATOP_PREVIEW_HOSTNAME?.trim().toLowerCase();
  if (!hostname || hostname.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(hostname)) return null;
  if (hostname === env.VERCEL_URL?.toLowerCase() || hostname === env.VERCEL_PROJECT_PRODUCTION_URL?.toLowerCase()) return null;
  return new URL(`https://${hostname}`);
}

function vercelPreviewOrigins(env: AppOriginEnvironment): URL[] {
  if (env.VERCEL !== "1" || env.VERCEL_ENV !== "preview") return [];
  const stable = stablePreviewOrigin(env);
  return [stable, ...[env.VERCEL_URL].flatMap((hostname) => {
    if (!hostname || !/^[a-z0-9][a-z0-9-]*\.vercel\.app$/i.test(hostname)) return [];
    return [new URL(`https://${hostname}`)];
  })].filter((origin): origin is URL => origin !== null);
}

export function stablePreviewOrigin(env: AppOriginEnvironment = process.env): URL | null {
  if (env.VERCEL !== "1" || env.VERCEL_ENV !== "preview") return null;
  if (env.YINSTATOP_PREVIEW_HOSTNAME !== undefined && env.YINSTATOP_PREVIEW_HOSTNAME.trim() !== "") return explicitPreviewOrigin(env);
  const hostname = env.VERCEL_BRANCH_URL;
  return hostname && /^[a-z0-9][a-z0-9-]*\.vercel\.app$/i.test(hostname) ? new URL(`https://${hostname}`) : null;
}

/** OAuth must establish its host-only cookies on the canonical Preview. */
export function matchesCanonicalPreviewRequest(requestUrl: string, env: AppOriginEnvironment = process.env): boolean {
  if (env.VERCEL !== "1" || env.VERCEL_ENV !== "preview") return true;
  const canonical = stablePreviewOrigin(env);
  if (!canonical) return false;
  try {
    const request = new URL(requestUrl);
    return request.origin === canonical.origin || (LOCAL_HOSTS.has(request.hostname) && configuredApplicationOrigin(env)?.origin === canonical.origin);
  } catch { return false; }
}

/** Return the validated canonical application origin, or null when not configured. */
export function configuredApplicationOrigin(env: AppOriginEnvironment = process.env): URL | null {
  const raw = env.APP_URL?.trim();
  const previewOrigins = vercelPreviewOrigins(env);
  if (env.VERCEL === "1" && env.VERCEL_ENV === "preview" && env.YINSTATOP_PREVIEW_HOSTNAME?.trim()) {
    // When explicitly assigned, canonical links must follow this domain. An
    // invalid override falls back only to the platform's individual URL;
    // Instagram authorization remains disabled until the operator corrects it.
    return explicitPreviewOrigin(env) ?? previewOrigins[0] ?? null;
  }
  // A production APP_URL shared with Preview must not send login links to production.
  if (previewOrigins.length) return previewOrigins.find((origin) => origin.origin === raw || `${origin.origin}/` === raw) ?? previewOrigins[0];
  if (!raw) return null;

  let origin: URL;
  try {
    origin = new URL(raw);
  } catch {
    throw new Error("APP_URL must be a valid application origin");
  }

  const isLocalHttp =
    origin.protocol === "http:" &&
    LOCAL_HOSTS.has(origin.hostname) &&
    env.NODE_ENV !== "production" &&
    (env.YINSTATOP_STAGING_MODE !== "1" || env.YINSTATOP_LOCAL_ONLY === "1");
  if (
    (origin.protocol !== "https:" && !isLocalHttp) ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  ) {
    throw new Error("APP_URL must be an HTTPS origin (HTTP is allowed only for localhost)");
  }
  return new URL(origin.origin);
}

/**
 * Resolve the app's canonical origin. Request-derived fallback is permitted
 * only for direct local HTTP development; forwarded headers are never trusted.
 */
export function applicationOrigin(requestUrl?: string, env: AppOriginEnvironment = process.env): URL {
  const previewOrigins = vercelPreviewOrigins(env);
  if (requestUrl && previewOrigins.length) {
    // Choose the actual preview alias only when Vercel explicitly identifies it for this deployment.
    try {
      const requestOrigin = new URL(requestUrl).origin;
      const preview = previewOrigins.find((origin) => origin.origin === requestOrigin);
      if (preview) return preview;
    } catch { /* Fall back to the configured origin. */ }
  }
  const configured = configuredApplicationOrigin(env);
  if (configured) return configured;

  if (requestUrl) {
    try {
      const request = new URL(requestUrl);
      if (request.protocol === "http:" && LOCAL_HOSTS.has(request.hostname)) {
        return new URL(request.origin);
      }
    } catch {
      // Do not use an invalid or untrusted request URL as an origin.
    }
  }
  throw new Error("APP_URL must be configured for non-local requests");
}

/** Resolve an internal path against the canonical app origin without allowing open redirects. */
export function applicationRedirect(destination: string, requestUrl?: string, env: AppOriginEnvironment = process.env): URL {
  if (
    !destination.startsWith("/") ||
    destination.startsWith("//") ||
    destination.startsWith("/\\") ||
    destination.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(destination)
  ) {
    throw new Error("Redirect destination must be an internal application path");
  }

  const origin = applicationOrigin(requestUrl, env);
  const result = new URL(destination, origin);
  if (result.origin !== origin.origin) throw new Error("Redirect destination must remain on the application origin");
  return result;
}
