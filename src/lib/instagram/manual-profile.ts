const INSTAGRAM_USERNAME = /^[A-Za-z0-9._]{1,30}$/;

export function parseManualInstagramEntry(usernameInput: unknown, followersInput: unknown): { username: string; profileUrl: string; followers: number | null } | null {
  if (typeof usernameInput !== "string") return null;
  const profileUrl = normalizeManualInstagramUrl(usernameInput);
  const username = profileUrl ? manualInstagramUsername(profileUrl) : null;
  const followers = followersInput === "" || followersInput === null || followersInput === undefined
    ? null
    : typeof followersInput === "number" && Number.isSafeInteger(followersInput) && followersInput >= 0 && followersInput <= 2_147_483_647
      ? followersInput
      : undefined;
  if (!username || !profileUrl || followers === undefined) return null;
  return { username, profileUrl, followers };
}

/** Normalize a user-submitted Instagram profile link without treating it as proof of ownership. */
export function normalizeManualInstagramUrl(value: string): string | null {
  const input = value.trim();
  if (!input) return "";

  let username = input.startsWith("@") ? input.slice(1) : input;
  if (/^https?:\/\//i.test(input)) {
    try {
      const url = new URL(input);
      if (
        url.protocol !== "https:" ||
        !["instagram.com", "www.instagram.com"].includes(url.hostname.toLowerCase()) ||
        url.search ||
        url.hash
      ) return null;
      const segments = url.pathname.split("/").filter(Boolean);
      if (segments.length !== 1) return null;
      username = segments[0];
    } catch {
      return null;
    }
  } else if (input.includes("://") || input.includes("/")) {
    return null;
  }

  if (!INSTAGRAM_USERNAME.test(username)) return null;
  return `https://www.instagram.com/${username.toLowerCase()}/`;
}

export function manualInstagramUsername(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = normalizeManualInstagramUrl(value);
  if (!normalized) return null;
  const username = normalized.split("/").filter(Boolean).at(-1);
  return username ?? null;
}
