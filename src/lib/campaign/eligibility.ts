export interface CampaignEligibilityMetrics {
  followers: number | null | undefined;
  engagementRate: number | null | undefined;
}

export interface CampaignRequirements {
  minFollowers: number;
  minEngagementRate: number;
}

export function evaluateCreatorCampaignEligibility(
  metrics: CampaignEligibilityMetrics | null,
  requirements: CampaignRequirements,
) {
  const followersVerified = requirements.minFollowers <= 0 || metrics?.followers != null;
  const engagementVerified = requirements.minEngagementRate <= 0 || metrics?.engagementRate != null;
  const failsVerifiedRequirement = Boolean(
    (metrics?.followers != null && metrics.followers < requirements.minFollowers) ||
    (metrics?.engagementRate != null && metrics.engagementRate < requirements.minEngagementRate),
  );

  return {
    verified: followersVerified && engagementVerified,
    meetsRequirements: !failsVerifiedRequirement,
  };
}
