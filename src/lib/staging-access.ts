function constantTimeEqual(left: string, right: string): boolean {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let difference = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    difference |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return difference === 0;
}

const PUBLIC_STAGING_CALLBACK_PATHS = new Set([
  "/api/auth/instagram/callback",
  "/api/instagram/webhook",
  "/api/instagram/deauthorize",
  "/api/instagram/data-deletion",
  "/privacy",
  "/data-deletion",
]);

/** Public routes needed for third-party callbacks and policy verification. */
export function isPublicStagingPath(pathname: string): boolean {
  return PUBLIC_STAGING_CALLBACK_PATHS.has(pathname);
}

export function isStagingAccessAuthorized(
  authorization: string | null,
  expectedUsername: string | undefined,
  expectedPassword: string | undefined,
): boolean {
  if (!authorization || !expectedUsername || !expectedPassword) return false;
  const match = authorization.match(/^Basic\s+([A-Za-z0-9+/]+=*)$/i);
  if (!match) return false;

  try {
    const binary = atob(match[1]);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const decoded = new TextDecoder().decode(bytes);
    const separator = decoded.indexOf(":");
    if (separator < 0) return false;

    const usernameMatches = constantTimeEqual(decoded.slice(0, separator), expectedUsername);
    const passwordMatches = constantTimeEqual(decoded.slice(separator + 1), expectedPassword);
    return usernameMatches && passwordMatches;
  } catch {
    return false;
  }
}
