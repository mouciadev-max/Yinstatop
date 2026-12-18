import { META_UNIFIED_REQUIRED_SCOPES, instagramConfig } from "./config";
import { instagramGet, type InstagramProfile, type Page, type InstagramErrorCategory } from "./client";

export class UnifiedLoginError extends Error {
  readonly category: InstagramErrorCategory | "MISSING_PERMISSION";
  readonly metaCode?: number;
  readonly metaSubcode?: number;
  readonly metaType?: string;
  constructor(category: InstagramErrorCategory | "MISSING_PERMISSION", message: string, meta?: { code?: number; error_subcode?: number; type?: string }) {
    super(message); this.category = category; this.metaCode = meta?.code; this.metaSubcode = meta?.error_subcode; this.metaType = meta?.type; this.name = "UnifiedLoginError";
  }
}

type GraphError = { error?: { message?: string; code?: number; error_subcode?: number; type?: string } };
type CodeToken = { access_token?: string; token_type?: string; expires_in?: number } & GraphError;
type DebugToken = { data?: { app_id?: string; user_id?: string; type?: string; is_valid?: boolean; expires_at?: number; data_access_expires_at?: number; issued_at?: number; scopes?: string[] } } & GraphError;
export type UnifiedAccount = InstagramProfile & { account_type: "PROFESSIONAL" };
export type UnifiedConnection = {
  accessToken: string;
  tokenType: "BUSINESS_INTEGRATION_SYSTEM_USER";
  expiresAt: Date | null;
  issuedAt: Date;
  scopes: string[];
  clientBusinessId: string;
  metaSystemUserId: string;
  accounts: UnifiedAccount[];
};

function expiresAt(...timestamps: Array<number | undefined>) {
  const dates = timestamps.filter((value): value is number => typeof value === "number" && Number.isFinite(value) && value > 0)
    .map((value) => new Date(value * 1000));
  return dates.length ? new Date(Math.min(...dates.map((date) => date.getTime()))) : null;
}

export async function exchangeUnifiedAuthorizationCode(code: string, fetcher: typeof fetch = fetch) {
  const config = instagramConfig("meta_unified");
  if (!config.configured) throw new UnifiedLoginError("NOT_CONFIGURED", "Meta Unified Login is not configured");
  const url = new URL(`https://graph.facebook.com/v${config.version}/oauth/access_token`);
  url.searchParams.set("client_id", config.appId!);
  url.searchParams.set("client_secret", config.appSecret!);
  url.searchParams.set("redirect_uri", config.redirectUri!);
  url.searchParams.set("code", code);
  const response = await fetcher(url, { signal: AbortSignal.timeout(12000), redirect: "error", cache: "no-store" });
  const body = await response.json().catch(() => ({})) as CodeToken;
  if (!response.ok || !body.access_token) throw new UnifiedLoginError(body.error?.code === 190 ? "TOKEN_INVALID" : "UPSTREAM", "Meta authorization code exchange failed", body.error);
  return { accessToken: body.access_token, expiresIn: body.expires_in ?? 0, tokenType: body.token_type ?? "bearer" };
}

async function debugUnifiedToken(token: string): Promise<DebugToken["data"]> {
  const config = instagramConfig("meta_unified");
  if (!config.configured) throw new UnifiedLoginError("NOT_CONFIGURED", "Meta Unified Login is not configured");
  const appAccessToken = `${config.appId}|${config.appSecret}`;
  const response = await instagramGet<DebugToken>("debug_token", appAccessToken, { input_token: token }, "meta_unified");
  const data = response.data;
  if (!data?.is_valid || data.app_id !== config.appId) throw new UnifiedLoginError("TOKEN_INVALID", "Meta returned an invalid access token");
  const scopes = new Set(data.scopes ?? []);
  const missing = META_UNIFIED_REQUIRED_SCOPES.filter((scope) => !scopes.has(scope));
  if (missing.length) throw new UnifiedLoginError("MISSING_PERMISSION", `Meta token is missing required permission(s): ${missing.join(", ")}`);
  return data;
}

export async function getUnifiedConnection(accessToken: string): Promise<UnifiedConnection> {
  const deadline = Date.now() + 60_000;
  const [debug, business] = await Promise.all([
    debugUnifiedToken(accessToken),
    instagramGet<{ id?: string; client_business_id?: string }>("me", accessToken, { fields: "id,client_business_id" }, "meta_unified"),
  ]);
  const clientBusinessId = business.client_business_id;
  const metaSystemUserId = business.id ?? debug?.user_id;
  if (!clientBusinessId || !metaSystemUserId) throw new UnifiedLoginError("UPSTREAM", "Meta did not return its business and system-user identifiers");

  const accounts: UnifiedAccount[] = [];
  let page: Page<{ id: string; username?: string }> | undefined;
  const pages = new Set<string>();
  do {
    const next = page?.paging?.next;
    if (next) {
      if (pages.has(next) || pages.size >= 20) throw new UnifiedLoginError("UPSTREAM", "Instagram account discovery pagination did not complete");
      pages.add(next);
    }
    page = page?.paging?.next
      ? await instagramGet<Page<{ id: string; username?: string }>>(page.paging.next, accessToken, {}, "meta_unified", "assigned_accounts", deadline)
      : await instagramGet<Page<{ id: string; username?: string }>>("me/assigned_instagram_accounts", accessToken, { fields: "id,username" }, "meta_unified", "assigned_accounts", deadline);
    for (const asset of page.data ?? []) {
      if (!asset.id || accounts.some((account) => account.id === asset.id)) continue;
      const profile = await instagramGet<Omit<InstagramProfile, "account_type">>(asset.id, accessToken, {
        fields: "id,username,name,biography,profile_picture_url,followers_count,follows_count,media_count",
      }, "meta_unified", "assigned_profile", deadline);
      if (profile.id !== asset.id || !(profile.username ?? asset.username)) continue;
      accounts.push({ ...profile, username: profile.username ?? asset.username ?? "", account_type: "PROFESSIONAL" });
      if (accounts.length >= 100) break;
    }
  } while (page.paging?.next && accounts.length < 100);

  return {
    accessToken,
    tokenType: "BUSINESS_INTEGRATION_SYSTEM_USER",
    expiresAt: expiresAt(debug?.expires_at, debug?.data_access_expires_at),
    issuedAt: typeof debug?.issued_at === "number" && debug.issued_at > 0 ? new Date(debug.issued_at * 1000) : new Date(),
    scopes: debug?.scopes ?? [],
    clientBusinessId,
    metaSystemUserId,
    accounts,
  };
}
