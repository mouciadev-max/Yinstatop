import type { InstagramInsight } from "./client";

export function readInsightMetric(insights: InstagramInsight[] | undefined, ...names: string[]) {
  for (const name of names) {
    const item = insights?.find((entry) => entry.name === name);
    const value = item?.total_value?.value ?? item?.values?.at(-1)?.value;
    if (typeof value === "number" && Number.isFinite(value)) return Math.round(value);
  }
  return null;
}
