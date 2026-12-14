import type { NextRequest } from "next/server";
import { applicationOrigin } from "../app-origin";

export function hasSameOrigin(request: NextRequest) {
  const supplied = request.headers.get("origin");
  if (!supplied) return false;
  try {
    const origin = new URL(supplied);
    if (
      process.env.YINSTATOP_STAGING_MODE === "1" &&
      process.env.YINSTATOP_LOCAL_ONLY === "1" &&
      process.env.NODE_ENV !== "production"
    ) {
      const requestUrl = new URL(request.url);
      const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
      // Next.js can normalize the loopback host to localhost in request.url.
      return supplied === origin.origin &&
        requestUrl.protocol === "http:" && origin.protocol === "http:" &&
        loopback.has(requestUrl.hostname) && loopback.has(origin.hostname) &&
        origin.port === requestUrl.port;
    }
    const target = applicationOrigin(request.url);
    return origin.origin === target.origin;
  } catch {
    return false;
  }
}
