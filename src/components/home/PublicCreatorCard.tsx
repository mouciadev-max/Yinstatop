import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import SafeAvatar from "@/components/shared/SafeAvatar";
import type { PublicCreatorPreview } from "@/lib/public-homepage";

const followers = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

export default function PublicCreatorCard({ creator, profileHref }: { creator: PublicCreatorPreview; profileHref?: string }) {
  return (
    <article className="group flex min-w-0 flex-col rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 transition-colors hover:border-[var(--color-rule-2)]">
      <p className="mb-4 text-sm font-medium text-[var(--color-muted)]">
        {creator.position !== null && <span className="mr-2 font-semibold tabular-nums text-[var(--color-accent)]">#{creator.position}</span>}
        {creator.rankingLabel}
      </p>
      <div className="flex min-w-0 items-center gap-3">
        <SafeAvatar src={creator.avatarUrl} alt="" width={52} height={52} className="size-[52px] shrink-0 rounded-full object-cover" />
        <div className="min-w-0 break-words">
          <h3 className="font-semibold text-[var(--color-ink)]">{creator.displayName}</h3>
          <p className="text-xs text-[var(--color-muted)]">@{creator.instagramUsername}</p>
        </div>
      </div>
      <p className="mt-4 break-words text-sm text-[var(--color-muted)]">{creator.niche ?? "Niche not listed"}</p>
      <p className="mt-1 text-xs font-medium text-[var(--color-success)]">Instagram connected · verified data</p>
      <dl className="mt-5 space-y-2 border-t border-[var(--color-rule)] pt-4 text-sm">
        <div className="flex justify-between gap-2"><dt className="text-[var(--color-muted)]">Followers</dt><dd className="font-semibold tabular-nums">{followers.format(creator.followers)}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-[var(--color-muted)]">Engagement</dt><dd className="font-semibold tabular-nums">{creator.engagementRate == null ? "Unavailable" : `${creator.engagementRate.toFixed(1)}%`}</dd></div>
        <div className="flex justify-between gap-2"><dt className="text-[var(--color-muted)]">Yinstatop Score</dt><dd className="font-semibold tabular-nums">{creator.score == null ? "Unavailable" : creator.score.toFixed(1)}</dd></div>
      </dl>
      {profileHref && <Link href={profileHref} className="mt-auto inline-flex justify-between gap-2 pt-5 text-sm font-semibold text-[var(--color-accent)] hover:underline">View profile <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" /></Link>}
    </article>
  );
}
