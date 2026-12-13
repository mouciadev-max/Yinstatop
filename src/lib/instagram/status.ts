import type { SocialConnectionStatus } from "@prisma/client";

export function effectiveInstagramStatus(
  status: SocialConnectionStatus,
  tokenExpiresAt: Date | null,
  now = Date.now(),
): SocialConnectionStatus {
  return status === "CONNECTED" && tokenExpiresAt && tokenExpiresAt.getTime() <= now
    ? "REAUTH_REQUIRED"
    : status;
}
