const notices: Record<string, string> = {
  connected: "Instagram connected and initial synchronization completed.",
  partial: "Instagram connected. Initial sync completed with some metrics unavailable.",
  sync_failed: "Instagram is connected, but initial synchronization failed. Use Retry sync below.",
  reauthorize: "The account is linked, but Meta requires authorization again.",
  denied: "Instagram authorization was canceled. You can connect later.",
  reconnect_required: "Reconnect Instagram to resume analytics synchronization.",
  no_accounts: "Meta returned no eligible Instagram accounts. Confirm your professional account belongs to the selected business portfolio and try again.",
  permissions_required: "Meta did not grant all required permissions. Connect again and approve profile and Insights access.",
  token_invalid: "Meta could not validate the authorization. Connect again using the eligible Instagram account.",
  unconfigured: "Instagram authorization is unavailable for this deployment. Verify its Meta configuration and registered callback URL.",
  config_changed: "The Instagram configuration changed during authorization. Start Connect Instagram again.",
  preview_database: "Instagram is unavailable because the Preview database has not been verified. Contact the deployment administrator.",
  unavailable: "Instagram authorization is temporarily unavailable. Try again in a moment.",
  session_changed: "Your Creator session changed during authorization. Sign in again before connecting Instagram.",
  state_error: "Instagram authorization expired or was already used. Start a new connection from Settings.",
  sign_in_required: "Sign in as a Creator before connecting Instagram.",
  already_linked: "This Instagram account is already linked to another Creator.",
  profile_missing: "Your Creator profile is unavailable. Complete your profile before connecting Instagram.",
  unsupported: "Meta returned an unsupported account. Use an Instagram Creator or Business account.",
  error: "Instagram authorization could not be completed. Retry from Settings, and contact support if the problem continues.",
};

export function instagramConnectionNotice(outcome: string | null, status?: "CONNECTED" | "REAUTH_REQUIRED" | "DISCONNECTED" | null) {
  if (outcome && ["connected", "partial", "sync_failed", "reauthorize"].includes(outcome)) {
    if (status === undefined) return null;
    if (!status || status === "DISCONNECTED") return "Authorization returned, but no linked account was found for this Creator. Check the deployment and sign-in before trying again.";
    if (status === "REAUTH_REQUIRED") return notices.reauthorize;
  }
  return outcome && Object.hasOwn(notices, outcome) ? notices[outcome] : null;
}
