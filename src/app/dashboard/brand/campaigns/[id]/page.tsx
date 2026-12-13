import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import BrandCampaignDetailsClient from "./CampaignDetailsClient";

export const metadata = {
  title: "Campaign Details — Brand Dashboard — Yinstatop",
};

export const dynamic = "force-dynamic";

export default async function BrandCampaignDetailsPage({
  params,
}: Readonly<{ params: Promise<{ id: string }> }>) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }
  if (user.role !== "BRAND") {
    redirect("/dashboard/creator");
  }

  const brandProfile = await prisma.brandProfile.findUnique({
    where: { userId: user.id },
  });

  if (!brandProfile) {
    redirect("/dashboard/brand/profile");
  }

  const campaign = await prisma.campaign.findUnique({
    where: { id },
    include: {
      brand: {
        select: {
          companyName: true,
        },
      },
      applications: {
        include: {
          creator: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
              niche: true,
              followers: true,
              engagementRate: true,
              isVerified: true,
            },
          },
        },
        orderBy: { appliedAt: "desc" },
      },
      _count: {
        select: { applications: true, collaborations: true },
      },
    },
  });

  if (!campaign) {
    redirect("/dashboard/brand/campaigns");
  }

  if (campaign.brandId !== brandProfile.id) {
    redirect("/dashboard/brand/campaigns");
  }

  return (
    <div className="px-6 py-8 lg:px-8">
      <BrandCampaignDetailsClient campaign={campaign} />
    </div>
  );
}
