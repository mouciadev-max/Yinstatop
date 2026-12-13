type SyncResult = { ok: boolean; reason: string };

export function initialInstagramSyncOutcome(result: SyncResult): "connected" | "partial" | "sync_failed" | "reauthorize" {
  if (!result.ok) return result.reason === "reauth_required" ? "reauthorize" : "sync_failed";
  return result.reason === "partial" ? "partial" : "connected";
}
