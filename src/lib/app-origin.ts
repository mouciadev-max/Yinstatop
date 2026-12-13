const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
type AppOriginEnvironment = { APP_URL?: string; NODE_ENV?: string; YINSTATOP_STAGING_MODE?: string; YINSTATOP_LOCAL_ONLY?: string; [key: string]: string | undefined };

/** Return the validated canonical application origin, or null when not configured. */
export function configuredApplicationOrigin(env: AppOriginEnvironment = process.env): URL | null {
  const raw = env.APP_URL?.trim();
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
