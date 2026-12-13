const TRUSTED_AVATAR_HOSTS = ["ui-avatars.com", "fbcdn.net", "cdninstagram.com"];

export function isTrustedAvatarUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      TRUSTED_AVATAR_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

export function isMetaCdnAvatarUrl(value: string | null | undefined): value is string {
  if (!isTrustedAvatarUrl(value)) return false;
  try {
    const host = new URL(value).hostname;
    return ["fbcdn.net", "cdninstagram.com"].some((domain) => host === domain || host.endsWith(`.${domain}`));
  } catch {
    return false;
  }
}
