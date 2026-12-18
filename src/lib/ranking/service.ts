import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { comparablePercentile, hasComparableRankingCohort, RANKING_VERSION, scoreNormalizedCreator } from "./algorithm";

type Candidate = { creator: { id: string; niche: string | null; followers: number; engagementRate: number | null }; snapshots: { followers: number | null; reach: number | null; recordedAt: Date }[]; posts30: number; reachRate: number | null; growthRate: number | null };
function followerBand(followers: number) { return followers < 10_000 ? "NANO" : followers < 100_000 ? "MICRO" : followers < 1_000_000 ? "MID" : "MACRO"; }

export async function recalculateCreatorRankings() {
  const now = new Date(); const sevenDaysAgo = new Date(now.getTime() - 7 * 86400_000); const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400_000);
  const creators = await prisma.creatorProfile.findMany({ where: { socialAccounts: { some: { status: "CONNECTED", platform: "INSTAGRAM", OR: [{ tokenExpiresAt: null }, { tokenExpiresAt: { gt: now } }] } } }, select: { id: true, niche: true, followers: true, engagementRate: true, metrics: { where: { recordedAt: { gte: new Date(now.getTime() - 90 * 86400_000) }, metricSource: { in: ["instagram_login", "meta_unified"] } }, orderBy: { recordedAt: "desc" }, take: 20 }, mediaInsights: { where: { publishedAt: { gte: thirtyDaysAgo } }, select: { reach: true, publishedAt: true } } } });
  const candidates: Candidate[] = creators.flatMap((creator) => {
    const older = creator.metrics.find((snapshot) => snapshot.recordedAt <= sevenDaysAgo && snapshot.followers != null && snapshot.followers > 0);
    const latest = creator.metrics.find((snapshot) => snapshot.followers != null);
    if (!latest || latest.followers == null || now.getTime() - latest.recordedAt.getTime() > 7 * 86400_000 || !older || latest.recordedAt.getTime() - older.recordedAt.getTime() < 7 * 86400_000) return [];
    const growthRate = older?.followers ? ((latest.followers - older.followers) / older.followers) * 100 : null;
    const insights = creator.mediaInsights.filter((item) => item.reach != null);
    const reachRate = latest.followers > 0 && insights.length ? insights.reduce((sum,item)=>sum+(item.reach ?? 0),0) / insights.length / latest.followers : null;
    return [{ creator: { id: creator.id, niche: creator.niche, followers: latest.followers, engagementRate: latest.engagementRate }, snapshots: creator.metrics, posts30: creator.mediaInsights.length, reachRate, growthRate }];
  });
  const ranked = candidates.map((candidate) => {
    const engagementValues = candidates.filter((c)=>c.creator.engagementRate!=null).map((c)=>({id:c.creator.id,value:c.creator.engagementRate!}));
    const growthValues = candidates.filter((c)=>c.growthRate!=null).map((c)=>({id:c.creator.id,value:Math.max(-100,Math.min(100,c.growthRate!))}));
    const reachValues = candidates.filter((c)=>c.reachRate!=null).map((c)=>({id:c.creator.id,value:c.reachRate!}));
    const audienceValues = candidates.map((c)=>({id:c.creator.id,value:Math.log10(c.creator.followers+1)}));
    const consistencyValues = candidates.map((c)=>({id:c.creator.id,value:c.posts30}));
    const parts = { engagement: candidate.creator.engagementRate==null ? null : comparablePercentile(engagementValues,candidate.creator.id), growth: candidate.growthRate==null ? null : comparablePercentile(growthValues,candidate.creator.id), reach: candidate.reachRate==null ? null : comparablePercentile(reachValues,candidate.creator.id), audience: comparablePercentile(audienceValues,candidate.creator.id), consistency: comparablePercentile(consistencyValues,candidate.creator.id) };
    return { candidate, parts, result: scoreNormalizedCreator(parts) };
  }).filter((entry)=>entry.result.score!=null).sort((a,b)=>(b.result.score??0)-(a.result.score??0)||b.candidate.creator.followers-a.candidate.creator.followers||a.candidate.creator.id.localeCompare(b.candidate.creator.id));
  // A single creator is discoverable, but has no comparative percentile or score.
  // Leave any older ranking row as history; the read API validates cohort timestamps.
  if (!hasComparableRankingCohort(candidates.length)) return { ranked: 0, candidates: candidates.length };
  const nichePositions=new Map<string,number>();const categoryPositions=new Map<string,number>();
  if (!ranked.length) return { ranked: 0, candidates: candidates.length };
  const saved = await prisma.$transaction(async (tx) => {
    // Recheck and lock the cohort before publishing rankings. Account erasure
    // takes the same row locks, so disconnected accounts cannot regain rankings.
    const connected = await tx.$queryRaw<{ creatorId: string }[]>`SELECT "creatorId" FROM "SocialAccount" WHERE platform = 'INSTAGRAM' AND status = 'CONNECTED' AND ("tokenExpiresAt" IS NULL OR "tokenExpiresAt" > ${now}) AND "creatorId" IN (${Prisma.join(candidates.map((candidate) => candidate.creator.id))}) ORDER BY id FOR UPDATE`;
    if (new Set(connected.map((account) => account.creatorId)).size !== candidates.length) return 0;
    for (const [index, entry] of ranked.entries()) {
      const band=followerBand(entry.candidate.creator.followers);const niche=entry.candidate.creator.niche;
      const nichePosition=niche?nichePositions.get(niche)??0:0; if(niche)nichePositions.set(niche,nichePosition+1);
      const categoryPosition=categoryPositions.get(band)??0;categoryPositions.set(band,categoryPosition+1);
      await tx.creatorRanking.create({ data: { creatorId: entry.candidate.creator.id, overallScore: entry.result.score!, engagementScore: entry.parts.engagement, growthScore: entry.parts.growth, reachScore: entry.parts.reach, audienceScore: entry.parts.audience, consistencyScore: entry.parts.consistency, position: index + 1, nichePosition:niche?nichePosition+1:null, followerCategoryPosition:categoryPosition+1, niche, followerCategory:band, algorithmVersion: RANKING_VERSION, dataCompleteness: entry.result.completeness, calculatedAt: now } });
    }
    return ranked.length;
  });
  return { ranked: saved, candidates: candidates.length };
}

export function rankingMovement(current: number | null, previous: number | null) { return current == null || previous == null ? null : previous - current; }
