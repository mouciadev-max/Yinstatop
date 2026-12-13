import Link from "next/link";
import SafeAvatar from "@/components/shared/SafeAvatar";
import { ArrowUpRight } from "lucide-react";
import type { Creator } from "@/types/creator";

interface CreatorCardProps {
  creator: Creator;
}

function formatFollowers(count: number | null): string {
  if (count == null) return "Unavailable";
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(count);
}

export default function CreatorCard({ creator }: CreatorCardProps) {
  return (
    <Link
      href="/signup"
      aria-label={`Join Yinstatop to explore ${creator.name}'s profile`}
      className="group grid grid-cols-[34px_48px_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-[var(--color-rule)] bg-white p-4 transition duration-200 hover:border-[var(--color-rule-2)] hover:shadow-[var(--shadow-card)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] sm:grid-cols-[40px_56px_minmax(130px,1.5fr)_minmax(90px,.8fr)_minmax(100px,.8fr)_minmax(90px,.65fr)_132px] sm:gap-4 sm:px-5"
    >
      <span
        aria-label={creator.rank == null ? "Ranking pending" : creator.rankingState === "PROVISIONAL" ? "Provisional position 1" : `Rank ${creator.rank}`}
        className={`flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-semibold tabular-nums ${
          creator.rank === 1
            ? "border-amber-200 bg-amber-50 text-amber-700"
            : creator.rank === 2
              ? "border-slate-200 bg-slate-50 text-slate-600"
              : creator.rank === 3
                ? "border-orange-200 bg-orange-50 text-orange-700"
                : "border-[var(--color-rule)] bg-[var(--color-paper-2)] text-[var(--color-accent)]"
        }`}
      >
        {creator.rank == null ? "—" : creator.rankingState === "PROVISIONAL" ? "~1" : `#${creator.rank}`}
      </span>

      <SafeAvatar
        src={creator.profileImage}
        alt={`${creator.name} profile`}
        width={56}
        height={56}
        className="h-11 w-11 rounded-full bg-[var(--color-accent-soft)] object-cover ring-2 ring-white shadow-sm transition group-hover:ring-[var(--color-accent-soft)] sm:h-14 sm:w-14"
      />

      <div className="min-w-0">
        <h3 className="truncate text-sm font-semibold text-[var(--color-ink)] transition group-hover:text-[var(--color-accent)] sm:text-base">
          {creator.name}
        </h3>
        <p className="mt-1 truncate text-xs text-[var(--color-muted)] sm:text-sm">{creator.username}</p>
        <span className="mt-2 inline-flex rounded-full bg-[var(--color-accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--color-accent-deep)] sm:hidden">
          {creator.niche}
        </span>
      </div>

      <div className="hidden sm:block">
        <span className="inline-flex rounded-full border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-1.5 text-xs font-medium text-[var(--color-ink-2)]">
          {creator.niche}
        </span>
      </div>

      <div className="col-start-2 flex flex-col sm:col-start-auto">
        <span className="text-sm font-semibold tabular-nums text-[var(--color-ink)] sm:text-base">{formatFollowers(creator.followers)}</span>
        <span className="text-[11px] text-[var(--color-muted)]">Followers</span>
      </div>

      <div className="hidden sm:block">
        {creator.growthPercentage != null ? (
          <span className="text-sm font-semibold tabular-nums text-emerald-700">{creator.growthPercentage}%</span>
        ) : (
          <span className="text-xs text-[var(--color-muted)]">Unavailable</span>
        )}
      </div>

      <div className="col-start-3 row-start-3 flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] px-3 text-xs font-semibold text-[var(--color-ink-2)] transition group-hover:border-[var(--color-accent)] group-hover:text-[var(--color-accent)] sm:col-start-auto sm:row-start-auto sm:text-sm">
        <span>Explore profile</span>
        <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
      </div>
    </Link>
  );
}
