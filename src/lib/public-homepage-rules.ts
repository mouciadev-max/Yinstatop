export const PUBLIC_HOME_PREVIEW_LIMIT = 4;

export function isPublicCampaignEligible(
  campaign: { status: string; applicationDeadline: Date | null; endDate: Date | null },
  now: Date,
): boolean {
  return (campaign.status === "PUBLISHED" || campaign.status === "ACTIVE")
    && (!campaign.applicationDeadline || campaign.applicationDeadline >= now)
    && (!campaign.endDate || campaign.endDate > now);
}

export function rankPublicPreview<T extends { followers: number; score: number | null; tieBreaker?: string }>(items: T[], scoresComparable: boolean) {
  return [...items].sort((a, b) => {
    if (scoresComparable && a.score != null && b.score != null && a.score !== b.score) return b.score - a.score;
    return b.followers - a.followers || (a.tieBreaker ?? "").localeCompare(b.tieBreaker ?? "");
  }).slice(0, PUBLIC_HOME_PREVIEW_LIMIT).map((item, index) => ({
    item,
    position: scoresComparable || items.length === 1 ? index + 1 : null,
    rankingLabel: items.length === 1 ? "Provisional #1" : scoresComparable ? `Rank #${index + 1}` : "Discovery order · verified followers",
  }));
}
