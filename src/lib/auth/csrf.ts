import type { NextRequest } from "next/server";
import { applicationOrigin, configuredApplicationOrigin } from "../app-origin";

export function hasSameOrigin(request: NextRequest) {
  const supplied = request.headers.get("origin");
  if (!supplied) return false;
  try {
    const origin = new URL(supplied);
    if (supplied !== origin.origin) return false;
    if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") {
      if (process.env.VERCEL === "1" && process.env.VERCEL_ENV === "preview") {
        const requestOrigin = new URL(request.url);
        // Some hosted adapters expose a proxy-local request URL. Only the canonical
        // configured preview origin is accepted in that case.
        if (["localhost", "127.0.0.1", "[::1]"].includes(requestOrigin.hostname)) {
          return origin.origin === configuredApplicationOrigin()?.origin;
        }
        return origin.origin === requestOrigin.origin && origin.origin === applicationOrigin(request.url).origin;
      }
      return origin.origin === configuredApplicationOrigin()?.origin;
    }
    if (
      process.env.YINSTATOP_STAGING_MODE === "1" &&
      process.env.YINSTATOP_LOCAL_ONLY === "1"
    ) {
      const requestUrl = new URL(request.url);
      const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
      // Next.js can normalize the loopback host to localhost in request.url.
      return requestUrl.protocol === "http:" && origin.protocol === "http:" &&
        loopback.has(requestUrl.hostname) && loopback.has(origin.hostname) &&
        origin.port === requestUrl.port;
    }
    const target = applicationOrigin(request.url);
    return origin.origin === target.origin;
  } catch {
    return false;
  }
}
