import { INSTAGRAM_LOGIN_SCOPES, instagramConfig, type InstagramAuthProvider } from "./config";
export { createState, validState } from "./state";
export function authorizationUrl(state: string, provider?: InstagramAuthProvider) {
  const config = instagramConfig(provider);
  if (!config.configured) throw new Error("INSTAGRAM_NOT_CONFIGURED");
  if (config.provider === "meta_unified") {
    const url = new URL(`https://www.facebook.com/v${config.version}/dialog/oauth`);
    url.searchParams.set("client_id", config.appId!);
    url.searchParams.set("config_id", config.configId!);
    url.searchParams.set("redirect_uri", config.redirectUri!);
    url.searchParams.set("response_type", "code");
    // Meta requires this flag for Business Integration System User configurations
    // so the authorization-code response type overrides the dialog default.
    url.searchParams.set("override_default_response_type", "true");
    url.searchParams.set("state", state);
    // Unified Login otherwise carries through an existing Facebook session.
    // Meta documents prompt=login to show both Instagram and Facebook choices.
    url.searchParams.set("prompt", "login");
    url.searchParams.set("display", "popup");
    return url.toString();
  }
  const url = new URL("https://www.instagram.com/oauth/authorize");
  url.searchParams.set("client_id", config.appId!);
  url.searchParams.set("redirect_uri", config.redirectUri!);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", INSTAGRAM_LOGIN_SCOPES.join(","));
  url.searchParams.set("state", state);
  return url.toString();
}
