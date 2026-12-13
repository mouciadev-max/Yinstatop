export const VERIFIED_INSTAGRAM_METRIC_SOURCES = ["instagram_login", "meta_unified"] as const;

export function isVerifiedInstagramMetricSource(source: string | null | undefined): boolean {
  return source === "instagram_login" || source === "meta_unified";
}
