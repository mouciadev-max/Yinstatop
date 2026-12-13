export const INSTAGRAM_LOGIN_SCOPES = ["instagram_business_basic", "instagram_business_manage_insights"] as const;
export const META_UNIFIED_REQUIRED_SCOPES = ["instagram_basic", "instagram_manage_insights"] as const;

export type InstagramAuthProvider = "instagram_login" | "meta_unified";
export type InstagramAuthProviderDb = "INSTAGRAM_LOGIN" | "META_UNIFIED";
export type InstagramTokenType = "INSTAGRAM_USER" | "BUSINESS_INTEGRATION_SYSTEM_USER";

export function instagramAuthProvider(value = process.env.INSTAGRAM_AUTH_PROVIDER): InstagramAuthProvider | null {
  const normalized = value?.trim().toLowerCase() || "instagram_login";
  return normalized === "instagram_login" || normalized === "meta_unified" ? normalized : null;
}

export function providerToDatabase(provider: InstagramAuthProvider): InstagramAuthProviderDb {
  return provider === "meta_unified" ? "META_UNIFIED" : "INSTAGRAM_LOGIN";
}

export function providerFromDatabase(provider: InstagramAuthProviderDb | string | null | undefined): InstagramAuthProvider {
  return provider === "META_UNIFIED" ? "meta_unified" : "instagram_login";
}

export function instagramConfig(provider?: InstagramAuthProvider) {
  const selectedProvider = provider ?? instagramAuthProvider() ?? "instagram_login";
  const providerValid = provider !== undefined || instagramAuthProvider() !== null;
  provider = selectedProvider;
  const unified = provider === "meta_unified";
  const appId = unified ? process.env.META_APP_ID : process.env.INSTAGRAM_APP_ID;
  const appSecret = unified ? process.env.META_APP_SECRET : process.env.INSTAGRAM_APP_SECRET;
  const configId = unified ? process.env.META_CONFIG_ID : undefined;
  const redirectUri = process.env.INSTAGRAM_REDIRECT_URI;
  const appUrl = process.env.APP_URL;
  const version = unified ? process.env.META_API_VERSION : process.env.INSTAGRAM_API_VERSION;
  const normalizedVersion = version?.replace(/^v/, "");
  const encodedKey = process.env.INSTAGRAM_TOKEN_ENCRYPTION_KEY;
  let validKey = false;
  try { validKey = Boolean(encodedKey && Buffer.from(encodedKey, "base64").length === 32); } catch { validKey = false; }
  let validRedirect = false;
  let validAppUrl = false;
  try {
    const origin = configuredApplicationOrigin({ APP_URL: appUrl, NODE_ENV: process.env.NODE_ENV, YINSTATOP_STAGING_MODE: process.env.YINSTATOP_STAGING_MODE });
    validAppUrl = Boolean(origin);
    const url = new URL(redirectUri ?? "");
    validRedirect = validAppUrl && url.pathname === "/api/auth/instagram/callback" && url.origin === origin?.origin;
  } catch { validRedirect = false; }
  const validAppId = Boolean(appId && /^\d+$/.test(appId));
  const validVersion = Boolean(normalizedVersion && /^\d+\.\d+$/.test(normalizedVersion));
  const configured = Boolean(providerValid && validAppId && appSecret && validRedirect && validVersion && validKey && (!unified || (configId && /^\d+$/.test(configId))));
  return {
    provider,
    appId,
    appSecret,
    configId,
    redirectUri,
    appUrl,
    version: normalizedVersion,
    tokenType: unified ? "BUSINESS_INTEGRATION_SYSTEM_USER" as const : "INSTAGRAM_USER" as const,
    configured,
  };
}
import { configuredApplicationOrigin } from "../app-origin";
