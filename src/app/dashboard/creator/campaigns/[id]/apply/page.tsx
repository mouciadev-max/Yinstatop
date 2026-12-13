import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import CreatorApplyClient, { Campaign } from "./ApplyForm";
import { evaluateCreatorCampaignEligibility } from "@/lib/campaign/eligibility";

export const metadata = {
  title: "Apply to Campaign — Creator Dashboard — Yinstatop",
};

export const dynamic = "force-dynamic";

export default async function CreatorApplyPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }
  if (user.role !== "CREATOR") {
    redirect("/dashboard/brand");
  }

  const creatorProfile = await prisma.creatorProfile.findUnique({
    where: { userId: user.id },
    include: {
      socialAccounts: { where: { platform: "INSTAGRAM", status: "CONNECTED" }, take: 1, select: { id: true } },
      metrics: { where: { metricSource: { in: ["instagram_login", "meta_unified"] } }, orderBy: { recordedAt: "desc" }, take: 1, select: { followers: true, engagementRate: true } },
    },
  });

  if (!creatorProfile) {
    redirect("/dashboard/creator/profile");
  }

  const campaign = await prisma.campaign.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      totalBudget: true,
      creatorBudget: true,
      minFollowers: true,
      minEngagementRate: true,
      applicationDeadline: true,
      status: true,
      brand: {
        select: {
          companyName: true,
        },
      },
    },
  });

  if (!campaign) {
    redirect("/dashboard/creator/discover-campaigns");
  }

  const campaignData = {
    ...campaign,
    eligibilityVerified: creatorProfile.socialAccounts.length > 0 && evaluateCreatorCampaignEligibility(creatorProfile.metrics[0] ?? null, campaign).verified,
    applicationDeadline: campaign.applicationDeadline ? campaign.applicationDeadline.toISOString() : null,
  };

  const existingApplication = await prisma.campaignApplication.findUnique({
    where: {
      campaignId_creatorId: { campaignId: id, creatorId: creatorProfile.id },
    },
    select: { id: true },
  });

  if (existingApplication) {
    redirect(`/dashboard/creator/campaigns/${id}`);
  }

  const now = new Date();
  const isOpen =
    (campaign.status === "PUBLISHED" || campaign.status === "ACTIVE") &&
    (!campaign.applicationDeadline || campaign.applicationDeadline >= now);

  const metrics = creatorProfile.socialAccounts.length ? creatorProfile.metrics[0] ?? null : null;
  const meetsRequirements = evaluateCreatorCampaignEligibility(metrics, campaign).meetsRequirements;

  if (!isOpen || !meetsRequirements) {
    redirect(`/dashboard/creator/campaigns/${id}`);
  }

  return (
    <div className="px-6 py-8 lg:px-8">
      <CreatorApplyClient
        initialCampaign={campaignData as Campaign}
      />
    </div>
  );
}
