import { instagramConfig, type InstagramAuthProvider } from "./config";

export type InstagramErrorCategory = "NOT_CONFIGURED" | "RATE_LIMITED" | "PERMISSION_DENIED" | "TOKEN_INVALID" | "NOT_FOUND" | "TIMEOUT" | "CANCELLED" | "UPSTREAM";
export class InstagramApiError extends Error {
  readonly category: InstagramErrorCategory;
  readonly retryAfterSeconds?: number;
  readonly metaCode?: number;
  readonly metaSubcode?: number;
  readonly metaType?: string;
  constructor(category: InstagramErrorCategory, message: string, retryAfterSeconds?: number, meta?: { code?: number; error_subcode?: number; type?: string }) {
    super(message); this.category = category; this.retryAfterSeconds = retryAfterSeconds;
    this.metaCode = meta?.code; this.metaSubcode = meta?.error_subcode; this.metaType = meta?.type; this.name = "InstagramApiError";
  }
}
export type Page<T> = { data?: T[]; paging?: { next?: string; cursors?: { after?: string } } };
type MetaErrorBody = { error?: { message?: string; type?: string; code?: number; error_subcode?: number } };

const retryable = new Set(["RATE_LIMITED", "UPSTREAM", "TIMEOUT"]);
const MAX_ATTEMPTS = 3;
const MAX_RATE_LIMIT_WAIT_SECONDS = 10;
export function instagramRequestTimeoutMs(value = process.env.INSTAGRAM_API_TIMEOUT_MS) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= 1_000 && parsed <= 30_000 ? parsed : 12_000;
}
function safeEndpoint(path: string, explicit?: string) {
  if (explicit) return explicit;
  const pathname = path.startsWith("https://") ? new URL(path).pathname : path.split("?", 1)[0];
  if (pathname.endsWith("/insights")) return "insights";
  if (pathname.endsWith("/media")) return "media_list";
  if (pathname === "me" || pathname.endsWith("/me")) return "profile";
  return "graph_request";
}
function transportCategory(error: unknown): InstagramErrorCategory {
  if (error instanceof Error && error.name === "TimeoutError") return "TIMEOUT";
  if (error instanceof Error && error.name === "AbortError") return "CANCELLED";
  return "UPSTREAM";
}
function endpointDiagnostic(endpoint: string, attempt: number, durationMs: number, fields: Record<string, number | string | undefined>) {
  // Deliberately omit URLs, account/media IDs, query parameters, response bodies and tokens.
  console.info("[instagram-api]", JSON.stringify({ endpoint, attempt, durationMs, ...fields }));
}
function category(status: number, body: MetaErrorBody): InstagramErrorCategory {
  if (status === 429 || body.error?.code === 4 || body.error?.code === 17 || body.error?.code === 32 || body.error?.code === 80002) return "RATE_LIMITED";
  if (body.error?.code === 190) return "TOKEN_INVALID";
  if (status === 403 || body.error?.code === 10 || body.error?.code === 200) return "PERMISSION_DENIED";
  if (status === 404) return "NOT_FOUND";
  return "UPSTREAM";
}

function graphHost(provider: InstagramAuthProvider) { return provider === "meta_unified" ? "graph.facebook.com" : "graph.instagram.com"; }

export async function instagramGet<T>(path: string, token: string, params: Record<string, string> = {}, provider?: InstagramAuthProvider, diagnosticName?: string, deadlineAtMs?: number): Promise<T> {
  const config = instagramConfig(provider);
  if (!config.configured) throw new InstagramApiError("NOT_CONFIGURED", "Instagram integration is not configured");
  const host = graphHost(config.provider);
  const url = path.startsWith("https://") ? new URL(path) : new URL(`https://${host}/v${config.version}/${path.replace(/^\//, "")}`);
  if (url.origin !== `https://${host}` || url.username || url.password || !url.pathname.startsWith(`/v${config.version}/`)) throw new InstagramApiError("UPSTREAM", "Unexpected Instagram API origin or version");
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  url.searchParams.set("access_token", token);
  let lastError: unknown;
  const endpoint = safeEndpoint(path, diagnosticName);
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const startedAt = Date.now();
    try {
      const remainingMs = deadlineAtMs === undefined ? Infinity : deadlineAtMs - Date.now();
      if (remainingMs <= 0) throw new InstagramApiError("TIMEOUT", "Instagram synchronization deadline exceeded");
      const response = await fetch(url, { signal: AbortSignal.timeout(Math.max(1, Math.min(instagramRequestTimeoutMs(), remainingMs))), redirect: "error", cache: "no-store" });
      const body = await response.json().catch(() => null) as MetaErrorBody | null;
      if (!response.ok) {
        const kind = category(response.status, body ?? {});
        const retryHeader = response.headers.get("retry-after");
        const delay = retryHeader && /^\d+$/.test(retryHeader) ? Number(retryHeader) : retryHeader ? Math.ceil((Date.parse(retryHeader) - Date.now()) / 1000) : 0;
        const error = new InstagramApiError(kind, "Instagram API request failed", Number.isFinite(delay) && delay > 0 ? delay : undefined, body?.error);
        endpointDiagnostic(endpoint, attempt, Date.now() - startedAt, { outcome: "http_error", status: response.status, category: kind, metaCode: error.metaCode, metaSubcode: error.metaSubcode });
        if (!retryable.has(kind) || attempt === MAX_ATTEMPTS || (kind === "UPSTREAM" && response.status < 500 && response.status !== 408 && ![1, 2].includes(body?.error?.code ?? 0))) throw error;
        if (kind === "RATE_LIMITED" && error.retryAfterSeconds && error.retryAfterSeconds > MAX_RATE_LIMIT_WAIT_SECONDS) throw error;
        lastError = error;
        const retryDelayMs = kind === "RATE_LIMITED" && error.retryAfterSeconds
          ? error.retryAfterSeconds * 1000
          : Math.min(500 * 2 ** (attempt - 1), 2_000);
        if (deadlineAtMs !== undefined && Date.now() + retryDelayMs >= deadlineAtMs) throw error;
        await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
        continue;
      }
      if (!body || typeof body !== "object" || Array.isArray(body) || body.error) throw new InstagramApiError("UPSTREAM", "Invalid Instagram response");
      endpointDiagnostic(endpoint, attempt, Date.now() - startedAt, { outcome: "success", status: response.status });
      return body as T;
    } catch (error) {
      if (error instanceof InstagramApiError) throw error;
      else {
        const kind = transportCategory(error);
        endpointDiagnostic(endpoint, attempt, Date.now() - startedAt, { outcome: "transport_error", category: kind, errorName: error instanceof Error ? error.name : "UnknownError" });
        const mapped = new InstagramApiError(kind, kind === "TIMEOUT" ? "Instagram API request timed out" : kind === "CANCELLED" ? "Instagram API request was cancelled" : "Instagram API transport failed");
        lastError = mapped;
        if (!retryable.has(kind) || attempt === MAX_ATTEMPTS) throw mapped;
      }
      const retryDelayMs = Math.min(500 * 2 ** (attempt - 1), 2_000);
      if (deadlineAtMs !== undefined && Date.now() + retryDelayMs >= deadlineAtMs) throw lastError;
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }
  throw lastError instanceof Error ? lastError : new InstagramApiError("UPSTREAM", "Instagram API request failed");
}

export type InstagramProfile = { id: string; username: string; name?: string; biography?: string; account_type?: string; profile_picture_url?: string; followers_count?: number; follows_count?: number; media_count?: number };
export type InstagramMedia = { id: string; media_type?: string; caption?: string; permalink?: string; timestamp?: string; like_count?: number; comments_count?: number; thumbnail_url?: string; media_url?: string };
export async function getProfile(token: string, accountId?: string, provider?: InstagramAuthProvider, deadlineAtMs?: number) {
  const selected = provider ?? instagramConfig().provider;
  // `account_type` is available in Instagram Login responses, but isn't a
  // supported field on the Unified Login IG User edge. Keep the requests
  // provider-specific so one unsupported field cannot break every sync.
  const fields = selected === "meta_unified"
    ? "id,username,name,biography,profile_picture_url,followers_count,follows_count,media_count"
    : "id,username,name,biography,account_type,profile_picture_url,followers_count,follows_count,media_count";
  return instagramGet<InstagramProfile>(selected === "meta_unified" ? `${accountId}` : "me", token, { fields }, selected, "profile", deadlineAtMs);
}
export async function getMedia(token: string, limit = 50, accountId?: string, provider?: InstagramAuthProvider, deadlineAtMs?: number) {
  const selected = provider ?? instagramConfig().provider;
  const path = selected === "meta_unified" ? `${accountId}/media` : "me/media";
  return instagramGet<Page<InstagramMedia>>(path, token, { fields: "id,media_type,caption,permalink,timestamp,like_count,comments_count", limit: String(Math.min(Math.max(limit, 1), 100)) }, selected, "media_list", deadlineAtMs);
}
export async function getAllMedia(token: string, maxItems = 100, accountId?: string, provider?: InstagramAuthProvider, deadlineAtMs?: number) {
  const selected = provider ?? instagramConfig().provider;
  const items = new Map<string, InstagramMedia>();
  const pages = new Set<string>();
  let page = await getMedia(token, Math.min(100, maxItems), accountId, selected, deadlineAtMs);
  for (;;) {
    for (const item of page.data ?? []) if (item.id) items.set(item.id, item);
    const next = page.paging?.next;
    if (!next || items.size >= maxItems) return [...items.values()].slice(0, maxItems);
    if (pages.has(next) || pages.size >= 20) throw new InstagramApiError("UPSTREAM", "Instagram media pagination did not complete");
    pages.add(next);
    page = await instagramGet<Page<InstagramMedia>>(next, token, {}, selected, "media_page", deadlineAtMs);
  }
}
export type InstagramInsight = { name: string; period?: string; values?: { value: number; end_time?: string }[]; total_value?: { value: number } };
export async function getAccountInsights(token: string, accountId: string, provider?: InstagramAuthProvider, deadlineAtMs?: number) {
  const selected = provider ?? instagramConfig().provider;
  return instagramGet<{ data?: InstagramInsight[] }>(`${accountId}/insights`, token, { metric: "reach,views,shares,saves,total_interactions", period: "day", metric_type: "total_value" }, selected, "account_insights", deadlineAtMs);
}
export async function getMediaInsights(token: string, mediaId: string, provider?: InstagramAuthProvider, deadlineAtMs?: number) {
  const selected = provider ?? instagramConfig().provider;
  return instagramGet<{ data?: InstagramInsight[] }>(`${mediaId}/insights`, token, { metric: "reach,views,likes,comments,saved,shares,total_interactions" }, selected, "media_insights", deadlineAtMs);
}
