import type { NextRequest } from "next/server";
import { applicationOrigin } from "../app-origin";

export function hasSameOrigin(request: NextRequest) {
  const supplied = request.headers.get("origin");
  if (!supplied) return false;
  try {
    const origin = new URL(supplied);
    if (process.env.YINSTATOP_LOCAL_ONLY === "1" && process.env.NODE_ENV !== "production") {
      const requestUrl = new URL(request.url);
      const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);
      return requestUrl.protocol === "http:" && loopback.has(requestUrl.hostname) && origin.origin === requestUrl.origin;
    }
    const target = applicationOrigin(request.url);
    return origin.origin === target.origin;
  } catch {
    return false;
  }
}
