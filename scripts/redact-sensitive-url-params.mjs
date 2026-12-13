const SENSITIVE_QUERY_PARAM = /([?&](?:hub(?:\.|%2e|_)verify_token|code|state|access_token|refresh_token|client_secret|oauth_token|signed_request|id_token)=)[^&\s]*/gi;

export function redactSensitiveUrlParams(line) {
  return line.replace(SENSITIVE_QUERY_PARAM, "$1[REDACTED]");
}
