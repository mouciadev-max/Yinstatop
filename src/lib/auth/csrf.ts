import type { NextRequest } from "next/server";
import { applicationOrigin, configuredApplicationOrigin } from "../app-origin";

export function hasSameOrigin(request: NextRequest) {
  const supplied = request.headers.get("origin");
  if (!supplied) return false;
  try {
    const origin = new URL(supplied);
    if (supplied !== origin.origin) return false;
    if (process.env.NODE_ENV === "production" || process.env.VERCEL === "1") {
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
