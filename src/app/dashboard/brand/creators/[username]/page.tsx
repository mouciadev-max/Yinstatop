import Link from "next/link";
import SafeAvatar from "@/components/shared/SafeAvatar";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { CreatorProfileActions } from "./CreatorProfileActions";
import { manualInstagramUsername } from "@/lib/instagram/manual-profile";
import { redirect } from "next/navigation";

export const metadata = {
  title: "Creator Profile — Yinstatop Brand Dashboard",
};

export default async function BrandCreatorProfilePage({
  params,
}: Readonly<{ params: Promise<{ username: string }> }>) {
  const { username } = await params;

  const profile = await prisma.creatorProfile.findFirst({
    where: { OR: [{ username }, { id: username }] },
    include: {
      user: { select: { id: true, name: true, role: true } },
      metrics: {
        where: { metricSource: { in: ["instagram_login", "meta_unified"] } },
        orderBy: { recordedAt: "desc" },
        take: 2,
      },
      socialAccounts: { where: { platform: "INSTAGRAM", status: "CONNECTED" }, select: { username: true, shareInsightsWithBrands: true } },
    },
  });

  if (!profile || profile.user.role !== "CREATOR") {
    return (
      <div className="px-6 py-8 lg:px-8">
        <h1 className="text-2xl font-extrabold tracking-tight text-[var(--color-ink)] mb-6">Creator Not Found</h1>
        <div className="max-w-md rounded-2xl border border-[var(--color-rule)] bg-white p-8 text-center">
          <p className="text-sm text-[var(--color-muted)]">The creator profile you are looking for does not exist.</p>
          <Link
            href="/dashboard/brand/discover-creators"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent)]/10"
          >
            Back to Discover Creators
          </Link>
        </div>
      </div>
    );
  }

  const connectedInstagram = profile.socialAccounts.some((account) => account.shareInsightsWithBrands);
  if (profile.socialAccounts.length > 0 && !connectedInstagram) {
    redirect("/dashboard/brand/discover-creators");
  }

  const sortedMetrics = profile.metrics
    .slice()
    .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
  const latest = sortedMetrics[0];
  const previous = sortedMetrics[1];
  const instagramAccount = profile.socialAccounts[0];
  const isInstagramVerified = Boolean(instagramAccount);
  const instagramUsername = instagramAccount?.username ?? manualInstagramUsername(profile.instagramUrl);
  const shareInsights = Boolean(instagramAccount?.shareInsightsWithBrands);
  const growth =
    shareInsights && latest?.followers != null && previous?.followers != null && previous.followers > 0
      ? ((latest.followers - previous.followers) / previous.followers) * 100
      : null;

  const profileData = {
    id: profile.id,
    username: profile.username,
    instagramUsername,
    displayName: profile.displayName,
    name: profile.user.name,
    bio: profile.bio,
    niche: profile.niche,
    location: profile.location,
    avatarUrl: profile.avatarUrl,
    instagramUrl: profile.instagramUrl,
    youtubeUrl: profile.youtubeUrl,
    tiktokUrl: profile.tiktokUrl,
    followers: shareInsights ? latest?.followers ?? null : null,
    engagementRate: shareInsights ? latest?.engagementRate ?? null : null,
    averageLikes: shareInsights ? latest?.averageLikes ?? null : null,
    averageComments: shareInsights ? latest?.averageComments ?? null : null,
    totalReach: shareInsights ? latest?.totalReach ?? latest?.reach ?? null : null,
    shareInsights,
    isInstagramVerified,
    isVerified: profile.isVerified,
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  };

  return (
    <div className="creator-profile-editorial px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="creator-profile-hero flex flex-col lg:flex-row lg:items-start gap-6 mb-8">
        <div className="flex-shrink-0">
          {profile.avatarUrl ? (
            <SafeAvatar
              src={profile.avatarUrl}
              alt={`${profile.displayName ?? profile.user.name} profile`}
              width={120}
              height={120}
              className="h-30 w-30 rounded-full object-cover border border-[var(--color-rule)]"
            />
          ) : (
            <div className="h-30 w-30 rounded-full bg-[var(--color-accent-soft)] flex items-center justify-center text-3xl font-semibold text-[var(--color-accent)] border border-[var(--color-rule)]">
              {profile.displayName?.charAt(0) || profile.user.name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <div className="flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-[var(--color-ink)]">
                {profile.displayName ?? profile.user.name}
              </h1>
              {profile.username && (
                <p className="text-lg font-semibold text-[var(--color-accent)]">@{profile.username}</p>
              )}
              {!profile.username && instagramUsername && <p className="text-lg font-semibold text-[var(--color-accent)]">@{instagramUsername}</p>}
            </div>
            {profile.isVerified && (
              <span className="flex items-center gap-1.5 rounded-full border border-[var(--color-accent)] bg-white px-3 py-1 text-xs font-semibold text-[var(--color-accent)] shadow-sm">
                <span className="h-3 w-3 rounded-full bg-[var(--color-accent)]"></span>
                Yinstatop verified
              </span>
            )}
          </div>
          <span className={`mb-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${isInstagramVerified ? "bg-emerald-50 text-emerald-800" : profile.instagramUrl ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
            {isInstagramVerified ? "Instagram connected · ownership verified" : profile.instagramUrl ? "Manual profile · unverified" : "Instagram not added"}
          </span>
          {profile.niche && (
            <p className="text-sm text-[var(--color-muted)] mb-2">
              <span className="font-semibold text-[var(--color-ink)]">Niche:</span>{" "}
              {profile.niche}
            </p>
          )}
          {profile.location && (
            <p className="text-sm text-[var(--color-muted)] mb-4">
              <span className="font-semibold text-[var(--color-ink)]">Location:</span>{" "}
              {profile.location}
            </p>
          )}
          {profile.bio && (
            <p className="text-sm leading-6 text-[var(--color-muted)] mb-4">{profile.bio}</p>
          )}
          <div className="flex flex-wrap gap-3">
            {profile.instagramUrl && (
              <a
                href={profile.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-3 py-2 text-xs font-semibold text-[var(--color-ink)] transition hover:border-purple-300 hover:text-[var(--color-accent)]"
              >
                <span>IG</span>
                Instagram
              </a>
            )}
            {profile.youtubeUrl && (
              <a
                href={profile.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-3 py-2 text-xs font-semibold text-[var(--color-ink)] transition hover:border-purple-300 hover:text-[var(--color-accent)]"
              >
                <span>YT</span>
                YouTube
              </a>
            )}
            {profile.tiktokUrl && (
              <a
                href={profile.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-3 py-2 text-xs font-semibold text-[var(--color-ink)] transition hover:border-purple-300 hover:text-[var(--color-accent)]"
              >
                <span>TT</span>
                TikTok
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        <CreatorProfileActions profile={profileData} growth={growth} />
      </div>

      <div className="mt-8 flex justify-center">
        <Link
          href="/dashboard/brand/discover-creators"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-accent)] hover:underline"
        >
          Back to Discover Creators
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}
