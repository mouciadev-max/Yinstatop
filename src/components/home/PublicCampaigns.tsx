import type { Role } from "@prisma/client";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import SafeAvatar from "@/components/shared/SafeAvatar";
import type { PublicCampaignPreview } from "@/lib/public-homepage";
import { homepageLink, publicCampaignBudget } from "@/lib/public-homepage-rules";

const deadlineDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

export default function PublicCampaigns({ campaigns, role }: { campaigns: PublicCampaignPreview[] | null; role: Role | null }) {
  return (
    <section id="campaigns" aria-labelledby="public-campaigns-title" className="scroll-mt-24 border-y border-[var(--color-rule)] bg-[var(--color-paper)] px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <h2 id="public-campaigns-title" className="text-3xl font-semibold tracking-[-0.045em] text-[var(--color-ink)] sm:text-4xl">Brand campaigns</h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--color-muted)] sm:text-base">Explore open briefs from Brands looking for Creators.</p>
        {campaigns?.length ? (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {campaigns.map((campaign) => {
              const detail = `/dashboard/creator/campaigns/${encodeURIComponent(campaign.id)}`;
              return (
                <article key={campaign.id} className="flex min-w-0 flex-col rounded-xl border border-[var(--color-rule)] bg-[var(--background)] p-5 transition-colors hover:border-[var(--color-rule-2)]">
                  <div className="flex min-w-0 items-center gap-3">
                    {campaign.brandLogo ? <SafeAvatar src={campaign.brandLogo} alt="" width={38} height={38} className="size-[38px] shrink-0 rounded-lg object-cover" /> : (
                      <span aria-hidden="true" className="grid size-[38px] shrink-0 place-items-center rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm font-semibold">{campaign.brandName.charAt(0).toUpperCase()}</span>
                    )}
                    <p className="min-w-0 break-words text-sm font-medium text-[var(--color-ink-2)]">{campaign.brandName}</p>
                  </div>
                  <h3 className="mt-4 break-words text-lg font-semibold leading-snug text-[var(--color-ink)]">{campaign.title}</h3>
                  <p className="mt-2 break-words text-sm text-[var(--color-muted)]">{campaign.category || "Category not listed"}</p>
                  <dl className="my-4 space-y-2 border-y border-[var(--color-rule)] py-4 text-sm">
                    <div className="flex justify-between gap-3"><dt className="shrink-0 text-[var(--color-muted)]">Platform</dt><dd className="min-w-0 break-words text-right">{campaign.platform ?? "Not specified"}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="shrink-0 text-[var(--color-muted)]">Budget</dt><dd className="min-w-0 break-words text-right font-semibold tabular-nums">{publicCampaignBudget(campaign.minBudget, campaign.maxBudget)}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="shrink-0 text-[var(--color-muted)]">Deadline</dt><dd>{campaign.deadline ? <time dateTime={campaign.deadline}>{deadlineDate.format(new Date(campaign.deadline))}</time> : "Not listed"}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-[var(--color-muted)]">Status</dt><dd className="text-right font-medium text-[var(--color-success)]">{campaign.status === "ACTIVE" ? "Active" : "Open"}</dd></div>
                  </dl>
                  <div className="mt-auto flex flex-wrap items-baseline justify-between gap-3 text-sm font-semibold text-[var(--color-accent)]">
                    <Link href={homepageLink(detail, role)} className="inline-flex items-center gap-1 hover:underline">View campaign <ArrowUpRight aria-hidden="true" className="size-4" /></Link>
                    {role !== "BRAND" && <Link href={homepageLink(`${detail}/apply`, role)} className="hover:underline">Apply now</Link>}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-dashed border-[var(--color-rule-2)] px-5 py-8">
            <h3 className="font-semibold">{campaigns === null ? "Campaigns are temporarily unavailable" : "No open campaigns yet"}</h3>
            <p className="mt-2 text-sm text-[var(--color-muted)]">{campaigns === null ? "Reload this page to try again." : "Published briefs appear here while applications are open."}</p>
          </div>
        )}
        <Link href={homepageLink("/dashboard/creator/discover-campaigns", role)} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--color-rule)] px-4 text-sm font-semibold text-[var(--color-ink-2)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]">View all campaigns <ArrowRight aria-hidden="true" className="size-4" /></Link>
      </div>
    </section>
  );
}
