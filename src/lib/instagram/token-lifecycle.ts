import type { InstagramAuthProvider, InstagramTokenType } from "./config";

export type TokenRenewalAction = "none" | "refresh_instagram_user" | "reconnect";

const REFRESH_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_REFRESH_AGE_MS = 24 * 60 * 60 * 1000;

export function tokenRenewalAction(input: {
  provider: InstagramAuthProvider;
  tokenType: InstagramTokenType;
  expiresAt: Date | null;
  issuedAt: Date | null;
  now?: number;
}): TokenRenewalAction {
  const now = input.now ?? Date.now();
  if (!input.expiresAt) return "none";
  if (input.expiresAt.getTime() <= now) return "reconnect";
  if (input.expiresAt.getTime() >= now + REFRESH_WINDOW_MS) return "none";

  if (input.provider === "meta_unified") {
    // Unified Login returns a Business Integration System User token. It is
    // normally configured not to expire. Do not send it to the fb_exchange_token
    // endpoint, which is for a different Facebook token flow.
    return "reconnect";
  }

  if (input.tokenType !== "INSTAGRAM_USER") return "reconnect";
  if (input.issuedAt && now - input.issuedAt.getTime() < MIN_REFRESH_AGE_MS) return "none";
  return "refresh_instagram_user";
}
