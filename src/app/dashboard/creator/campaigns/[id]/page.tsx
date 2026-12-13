import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { evaluateCreatorCampaignEligibility } from "@/lib/campaign/eligibility";
import { formatINR } from "@/lib/utils/format";

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pending",
  UNDER_REVIEW: "Under Review",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
};

export const metadata = {
  title: "Campaign Details — Creator Dashboard — Yinstatop",
};

export const dynamic = "force-dynamic";

export default async function CreatorCampaignDetailsPage({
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
    include: {
      brand: {
        select: {
          companyName: true,
          avatarUrl: true,
          industry: true,
          website: true,
        },
      },
    },
  });

  if (!campaign) {
    redirect("/dashboard/creator/discover-campaigns");
  }

  const existingApplication = await prisma.campaignApplication.findUnique({
    where: {
      campaignId_creatorId: { campaignId: id, creatorId: creatorProfile.id },
    },
    select: { id: true, status: true, appliedAt: true },
  });

  const now = new Date();
  const isOpen =
    (campaign.status === "PUBLISHED" || campaign.status === "ACTIVE") &&
    (!campaign.applicationDeadline || campaign.applicationDeadline >= now);

  const currentMetrics = creatorProfile.socialAccounts.length ? creatorProfile.metrics[0] ?? null : null;
  const eligibility = evaluateCreatorCampaignEligibility(currentMetrics, campaign);
  const meetsRequirements = eligibility.meetsRequirements;

  const deliverables = campaign.deliverables ? campaign.deliverables.split(",").filter(Boolean) : [];
  const categories = campaign.categories ? campaign.categories.split(",").filter(Boolean) : [];

  return (
    <div className="px-6 py-8 lg:px-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <Link
            href="/dashboard/creator/discover-campaigns"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-accent)] hover:underline mb-2"
          >
            <ChevronRight className="w-3 h-3" />
            Back to Discover
          </Link>
          <h1 className="text-2xl font-display font-extrabold tracking-wider text-[var(--color-ink)]">
            {campaign.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            {campaign.brand.companyName ?? "Unknown Brand"} &bull; {campaign.categories ?? "No category"}
          </p>
        </div>
        <CampaignStatusBadge status={campaign.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm overflow-hidden mb-8">
            <div className="p-6 border-b border-[var(--color-rule)]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm">
                    {campaign.brand.companyName?.charAt(0) || "B"}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-ink)]">
                      {campaign.brand.companyName ?? "Unknown Brand"}
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard/brand/profile"
                  className="text-xs font-semibold text-[var(--color-accent)] hover:underline"
                >
                  View Brand Profile <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            <div className="p-6">
              <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-3">About This Campaign</h2>
              {campaign.description && (
                <p className="text-sm text-[var(--color-ink)] leading-relaxed mb-4">
                  {campaign.description}
                </p>
              )}
              {campaign.objective && (
                <div className="mb-4">
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Objective</p>
                  <p className="text-sm text-[var(--color-ink)]">{campaign.objective}</p>
                </div>
              )}
              {campaign.targetAudience && (
                <div className="mb-4">
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Target Audience</p>
                  <p className="text-sm text-[var(--color-ink)]">{campaign.targetAudience}</p>
                </div>
              )}
              {campaign.location && (
                <div className="mb-4">
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Target Location</p>
                  <p className="text-sm text-[var(--color-ink)]">{campaign.location}</p>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm overflow-hidden mb-8">
            <div className="p-6 border-b border-[var(--color-rule)]">
              <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-3">Requirements</h2>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Platform</p>
                  <p className="text-sm text-[var(--color-ink)]">{campaign.platform ?? "Not specified"}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Categories</p>
                  <div className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <span key={cat} className="px-2 py-0.5 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-xs text-[var(--color-ink-2)]">
                        {cat.trim()}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Min. Followers</p>
                  <p className="text-sm text-[var(--color-ink)]">{campaign.minFollowers.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Min. Engagement Rate</p>
                  <p className="text-sm text-[var(--color-ink)]">{campaign.minEngagementRate.toFixed(2)}%</p>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Creators Required</p>
                  <p className="text-sm text-[var(--color-ink)]">{campaign.creatorsRequired}</p>
                </div>
                {campaign.deliverables && (
                  <div>
                    <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Deliverables</p>
                    <div className="flex flex-wrap gap-2">
                      {deliverables.map((d) => (
                        <span key={d} className="px-2 py-0.5 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-xs text-[var(--color-ink-2)]">
                          {d.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {campaign.startDate && (
                  <div>
                    <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Start Date</p>
                    <p className="text-sm text-[var(--color-ink)]">{new Date(campaign.startDate).toLocaleDateString()}</p>
                  </div>
                )}
                {campaign.endDate && (
                  <div>
                    <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">End Date</p>
                    <p className="text-sm text-[var(--color-ink)]">{new Date(campaign.endDate).toLocaleDateString()}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm overflow-hidden">
            <div className="p-6 border-b border-[var(--color-rule)]">
              <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-3">Compensation & Timeline</h2>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Total Budget</p>
                  <p className="text-sm font-bold text-[var(--color-ink)]">{formatINR(campaign.totalBudget)}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Per Creator Budget</p>
                  <p className={`text-sm font-bold ${campaign.creatorBudget ? "text-[var(--color-ink)]" : "text-[var(--color-muted)]"}`}>
                    {campaign.creatorBudget ? formatINR(campaign.creatorBudget) : "Not set (negotiable)"}
                  </p>
                </div>
              </div>
              <div className="space-y-3">
                {campaign.applicationDeadline && (
                  <div>
                    <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Application Deadline</p>
                    <p className="text-sm font-bold text-[var(--color-ink)]">
                      {new Date(campaign.applicationDeadline).toLocaleDateString()}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Status</p>
                  <span className={`text-xs font-display font-semibold px-2.5 py-1 rounded-pill ${getStatusColor(campaign.status)}`}>
                    {STATUS_LABELS[campaign.status] ?? campaign.status}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm p-6 sticky top-24">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Your Application</h2>

            {existingApplication ? (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">Status</p>
                <span className={`text-xs font-display font-semibold px-2.5 py-1 rounded-pill ${getApplicationStatusColor(existingApplication.status)}`}>
                  {STATUS_LABELS[existingApplication.status] ?? existingApplication.status}
                </span>
                <p className="text-xs text-[var(--color-muted)] mt-2">
                  Applied {new Date(existingApplication.appliedAt).toLocaleDateString()}
                </p>
                <Link
              href="/dashboard/creator/my-applications"
              className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent-soft)]"
            >
              <ArrowRight className="w-3 h-3" />
              View in My Applications
            </Link>
              </div>
            ) : (
              <>
                {!isOpen && (
                  <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 mb-4">
                    <p className="text-xs font-semibold text-[var(--color-muted)]">Not Accepting Applications</p>
                    <p className="text-xs text-[var(--color-ink-2)] mt-1">
                      {campaign.applicationDeadline && campaign.applicationDeadline < now
                        ? "The application deadline has passed."
                        : "This campaign is no longer accepting applications."}
                    </p>
                  </div>
                )}
                {!eligibility.verified && meetsRequirements && (
                  <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 mb-4">
                    <p className="text-xs font-semibold text-[var(--color-ink)]">Instagram requirements are unverified</p>
                    <p className="text-xs text-[var(--color-muted)] mt-1">You can still apply without connecting Instagram. Add relevant work samples and audience details for the Brand to review manually.</p>
                  </div>
                )}
                {!meetsRequirements && (
                  <div className="rounded-xl border border-[var(--color-error)] bg-[var(--color-error)]/10 p-4 mb-4">
                    <p className="text-xs font-semibold text-[var(--color-error)]">You Don&apos;t Meet Requirements</p>
                    <p className="text-xs text-[var(--color-ink-2)] mt-1">
                      You need at least {campaign.minFollowers.toLocaleString()} followers and {campaign.minEngagementRate.toFixed(2)}% engagement rate.
                    </p>
                  </div>
                )}
                {isOpen && meetsRequirements && (
                  <Link
                  href={`/dashboard/creator/campaigns/${id}/apply`}
                  className="w-full mb-4 inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] text-[var(--color-accent-ink)] font-display font-bold text-sm shadow-lg shadow-[var(--shadow-card)] transition hover:bg-[var(--color-accent-deep)] hover:shadow-purple-300"
                >
                  <ArrowRight className="w-3 h-3" />
                  Apply Now
                </Link>
                )}
                {!isOpen && !meetsRequirements && (
                  <p className="text-xs text-[var(--color-muted)] mt-2">
                    This campaign is not currently open for applications.
                  </p>
                )}
              </>
            )}
          </div>

          <div className="mt-6 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm p-6">
            <h3 className="text-sm font-display font-bold text-[var(--color-ink)] mb-3">Application Tips</h3>
            <ul className="space-y-2 text-xs text-[var(--color-muted)]">
              <li className="flex items-start gap-2">
                <span className="w-3 h-3 flex-shrink-0 text-[var(--color-accent)] mt-0.5">&#10004;</span>
                <span>Read the campaign requirements carefully before applying.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-3 h-3 flex-shrink-0 text-[var(--color-accent)] mt-0.5">&#10004;</span>
                <span>Write a personalized proposal that shows why you&apos;re a good fit.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-3 h-3 flex-shrink-0 text-[var(--color-accent)] mt-0.5">&#10004;</span>
                <span>Include relevant work samples from your portfolio.</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function CampaignStatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    DRAFT: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
    PUBLISHED: "text-[var(--color-accent)] bg-[var(--color-accent-soft)]",
    ACTIVE: "text-success bg-[var(--color-success)]/10",
    PAUSED: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
    COMPLETED: "text-[var(--color-ink-2)] bg-[var(--color-paper-2)]",
    CANCELLED: "text-[var(--color-error)] bg-[var(--color-error)]/10",
  };
  return (
    <span className={`text-[10px] font-display font-semibold px-2 py-0.5 rounded ${colors[status] ?? colors.DRAFT}`}>
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    DRAFT: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
    PUBLISHED: "text-[var(--color-accent)] bg-[var(--color-accent-soft)]",
    ACTIVE: "text-success bg-[var(--color-success)]/10",
    PAUSED: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
    COMPLETED: "text-[var(--color-ink-2)] bg-[var(--color-paper-2)]",
    CANCELLED: "text-[var(--color-error)] bg-[var(--color-error)]/10",
  };
  return colors[status] ?? colors.DRAFT;
}

function getApplicationStatusColor(status: string): string {
  const colors: Record<string, string> = {
    PENDING: "text-[var(--color-muted)] bg-[var(--color-paper-2)]",
    UNDER_REVIEW: "text-[var(--color-accent)] bg-[var(--color-accent-soft)]",
    ACCEPTED: "text-success bg-[var(--color-success)]/10",
    REJECTED: "text-[var(--color-error)] bg-[var(--color-error)]/10",
    WITHDRAWN: "text-[var(--color-ink-2)] bg-[var(--color-paper-2)]",
  };
  return colors[status] ?? colors.PENDING;
}
