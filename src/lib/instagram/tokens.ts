import { instagramConfig } from "./config";
import { InstagramApiError } from "./client";

type TokenResponse = { access_token?: string; token_type?: string; expires_in?: number; error_message?: string; error?: { message?: string; code?: number; type?: string } };
async function tokenRequest(url: URL) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), cache: "no-store" });
  const data = await response.json().catch(() => ({})) as TokenResponse;
  if (!response.ok || !data.access_token) {
    const category = data.error?.code === 190 || /invalid.*token|token.*expired|not authorized/i.test(data.error?.message ?? data.error_message ?? "") ? "TOKEN_INVALID" : "UPSTREAM";
    throw new InstagramApiError(category, data.error_message ?? data.error?.message ?? "Instagram token operation failed");
  }
  return { accessToken: data.access_token, expiresIn: data.expires_in ?? 0 };
}

export async function exchangeForLongLivedToken(shortToken: string) {
  const config = instagramConfig(); if (!config.configured) throw new InstagramApiError("NOT_CONFIGURED", "Instagram integration is not configured");
  const url = new URL("https://graph.instagram.com/access_token");
  url.searchParams.set("grant_type", "ig_exchange_token"); url.searchParams.set("client_secret", config.appSecret!); url.searchParams.set("access_token", shortToken);
  return tokenRequest(url);
}

export async function refreshLongLivedToken(token: string) {
  const url = new URL("https://graph.instagram.com/refresh_access_token");
  url.searchParams.set("grant_type", "ig_refresh_token"); url.searchParams.set("access_token", token);
  return tokenRequest(url);
}
