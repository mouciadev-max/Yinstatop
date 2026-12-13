export const RANKING_VERSION = "yinstatop-v1";
export function hasComparableRankingCohort(size: number) { return Number.isInteger(size) && size >= 2; }
/** Return an average-rank percentile only when at least two comparable values exist. */
export function comparablePercentile(values: { id: string; value: number }[], id: string): number | null {
  if (values.length < 2 || values.some((item) => !Number.isFinite(item.value))) return null;
  const target = values.find((item) => item.id === id)?.value;
  if (target === undefined) return null;
  const sorted = [...values].sort((a, b) => a.value - b.value || a.id.localeCompare(b.id));
  const first = sorted.findIndex((item) => item.value === target);
  let last = -1;
  for (let index = sorted.length - 1; index >= 0; index -= 1) {
    if (sorted[index].value === target) { last = index; break; }
  }
  if (first < 0 || last < 0) return null;
  return ((first + last) / 2 / (sorted.length - 1)) * 100;
}
export type RankingInput = { engagementRate: number | null; growthRate: number | null; reachRate: number | null; followers: number | null; postsInWindow: number | null };
const clamp = (n: number) => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0));
export function scoreNormalizedCreator(parts: { engagement: number | null; growth: number | null; reach: number | null; audience: number | null; consistency: number | null }) {
  const values = [parts.engagement, parts.growth, parts.reach, parts.audience, parts.consistency].map((v) => v == null ? null : clamp(v));
  const weights = [0.3, 0.25, 0.2, 0.15, 0.1];
  const availableWeight = values.reduce<number>((sum, value, i) => sum + (value == null ? 0 : weights[i]), 0);
  if (!availableWeight) return { score: null, completeness: 0 };
  const score = values.reduce<number>((sum, value, i) => sum + (value ?? 0) * (value == null ? 0 : weights[i]), 0) / availableWeight;
  return { score: Math.round(score * 100) / 100, completeness: Math.round(availableWeight * 10000) / 100 };
}
export function scoreCreator(input: RankingInput) {
  const parts = [input.engagementRate == null ? null : clamp(input.engagementRate * 10), input.growthRate == null ? null : clamp(50 + input.growthRate * 5), input.reachRate == null ? null : clamp(input.reachRate * 100), input.followers == null ? null : clamp(Math.log10(Math.max(0,input.followers)+1) / 7 * 100), input.postsInWindow == null ? null : clamp(input.postsInWindow / 12 * 100)];
  const weights = [0.3,0.25,0.2,0.15,0.1]; const present = parts.map((v,i)=>v == null ? 0 : weights[i]); const total = present.reduce((a,b)=>a+b,0); if (!total) return { score: null, completeness: 0 };
  const score = parts.reduce<number>((sum,v,i)=>sum+(v ?? 0)*present[i],0)/total; return { score: Math.round(score*100)/100, completeness: Math.round(total*10000)/100 };
}
