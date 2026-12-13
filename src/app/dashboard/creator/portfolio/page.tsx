import Link from "next/link";
import { ArrowUpRight, BriefcaseBusiness, ExternalLink } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";

export const metadata = { title: "Portfolio — Creator Dashboard — Yinstatop" };

export default async function PortfolioPage() {
  const user = await getCurrentUser();
  const profile = await prisma.creatorProfile.findUnique({
    where: { userId: user?.id ?? "" },
    select: { portfolioUrl: true, username: true, displayName: true },
  });
  const portfolioUrl = profile?.portfolioUrl?.trim();
  const isValidUrl = portfolioUrl && /^https?:\/\//i.test(portfolioUrl);

  return (
    <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Creator workspace"
        title="Portfolio"
        subtitle="Share a public collection of your work with brands considering a partnership."
        action={profile?.username ? <Link href={`/dashboard/creator/profile/${encodeURIComponent(profile.username)}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-sm font-semibold text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]">View public profile<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Link> : undefined}
      />

      {isValidUrl ? (
        <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)]"><BriefcaseBusiness className="h-5 w-5" aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <h2 className="font-semibold text-[var(--color-ink)]">Portfolio link</h2>
              <p className="mt-1 break-all text-sm text-[var(--color-muted)]">{portfolioUrl}</p>
              <a href={portfolioUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-accent-deep)]">Open portfolio<ExternalLink className="h-4 w-4" aria-hidden="true" /></a>
            </div>
          </div>
        </section>
      ) : (
        <EmptyState
          icon={<BriefcaseBusiness className="h-6 w-6" aria-hidden="true" />}
          title="Your portfolio link is empty"
          description="Add a portfolio link to your creator profile so brands can review your work."
          action={<Link href="/dashboard/creator/profile" className="inline-flex h-10 items-center rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-accent-deep)]">Manage profile</Link>}
        />
      )}

    </div>
  );
}
