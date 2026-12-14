"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import SafeAvatar from "@/components/shared/SafeAvatar";
import { useAuth } from "@/context/AuthContext";
import type { PublicCreatorPreview } from "@/lib/public-homepage";

function count(value: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

function jumpTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
}

export default function CreatorRankings({ creators, loadFailed = false }: { creators: PublicCreatorPreview[]; loadFailed?: boolean }) {
  const { user, isLoggedIn } = useAuth();
  const [search, setSearch] = useState("");
  useEffect(() => {
    const onSearch = (event: Event) => setSearch((event as CustomEvent<string>).detail ?? "");
    window.addEventListener("creator-search", onSearch);
    return () => window.removeEventListener("creator-search", onSearch);
  }, []);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? creators.filter((creator) => `${creator.displayName} ${creator.instagramUsername ?? ""} ${creator.niche}`.toLowerCase().includes(term)) : creators;
  }, [creators, search]);

  const viewAllHref = !isLoggedIn
    ? "/login?callbackUrl=%2Fdashboard%2Fcreator%2Frankings"
    : user?.role === "BRAND" ? "/dashboard/brand/rankings" : "/dashboard/creator/rankings";
  const searchStatus = search && !loadFailed
    ? `${visible.length} shared ${visible.length === 1 ? "creator matches" : "creators match"} for ${search}.`
    : "";

  return (
    <section id="rankings" aria-labelledby="public-rankings-title" className="marketing-section scroll-mt-24 bg-[var(--background)] px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <p role="status" className="sr-only">{searchStatus}</p>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="eyebrow inline-flex items-center gap-2"><Trophy aria-hidden="true" className="h-4 w-4" /> Creator discovery</p>
            <h2 id="public-rankings-title" className="mt-3 text-3xl font-semibold tracking-[-0.045em] text-[var(--color-ink)] sm:text-4xl">Creators to know</h2>
            <p className="mt-3 text-sm leading-6 text-[var(--color-muted)] sm:text-base">A small preview of connected Creators with recent, verified Instagram data who chose to share it.</p>
          </div>
          <Link href={viewAllHref} className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-[var(--color-rule)] bg-white px-4 text-sm font-semibold text-[var(--color-ink-2)] transition hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] sm:self-auto">View all rankings <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
        </div>

        {visible.length ? (
          <div className="mt-8 grid gap-3 sm:grid-cols-2">
            {visible.map((creator) => {
              const profileHref = !isLoggedIn
                ? `/login?callbackUrl=${encodeURIComponent(`/dashboard/brand/creators/${creator.username}`)}`
                : user?.role === "BRAND"
                  ? `/dashboard/brand/creators/${encodeURIComponent(creator.username)}`
                  : "/dashboard/creator/rankings";
              return (
                <article key={creator.username} className="group flex min-h-0 flex-col rounded-xl border border-[var(--color-rule)] bg-white p-5 transition-colors duration-150 hover:border-[var(--color-rule-2)]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <SafeAvatar src={creator.avatarUrl} alt={`${creator.displayName} profile picture`} width={52} height={52} className="h-13 w-13 rounded-full object-cover ring-2 ring-[var(--color-accent-soft)]" />
                      <div className="min-w-0">
                        <h3 className="truncate font-semibold text-[var(--color-ink)]">{creator.displayName}</h3>
                        {creator.instagramUsername && <p className="truncate text-xs text-[var(--color-muted)]">@{creator.instagramUsername}</p>}
                      </div>
                    </div>
                    <span className="shrink-0 border-l border-[var(--color-rule)] pl-3 text-xs font-semibold tabular-nums text-[var(--color-ink-2)]">{creator.position ? `#${creator.position}` : "Verified"}</span>
                  </div>
                  <p className="mt-4 text-xs font-medium text-[var(--color-muted)]">{creator.niche}</p>
                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[var(--color-rule)] pt-4">
                    <div><p className="text-lg font-semibold tabular-nums text-[var(--color-ink)]">{count(creator.followers)}</p><p className="text-[11px] text-[var(--color-muted)]">Verified followers</p></div>
                    <div><p className="text-lg font-semibold tabular-nums text-[var(--color-ink)]">{creator.engagementRate == null ? "Unavailable" : `${creator.engagementRate.toFixed(1)}%`}</p><p className="text-[11px] text-[var(--color-muted)]">Engagement</p></div>
                  </div>
                  <p className="mt-2 text-[11px] text-[var(--color-muted)]">{creator.rankingLabel}</p>
                  <Link href={profileHref} className="mt-3 inline-flex min-h-9 items-center justify-between gap-2 border-t border-[var(--color-rule)] pt-3 text-sm font-semibold text-[var(--color-accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]">View profile <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></Link>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-[var(--color-rule-2)] bg-white px-6 py-10 text-center">
            <h3 className="font-semibold text-[var(--color-ink)]">{loadFailed ? "Creator previews are temporarily unavailable" : search ? "No shared Creators match that search" : "Creator rankings are getting started"}</h3>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-[var(--color-muted)]">{loadFailed ? "The homepage is still available. Please try the ranking preview again shortly." : search ? "Try another name or niche." : "Verified previews appear when Creators connect Instagram, have recent data and choose to share it."}</p>
            {!search && !loadFailed && <Link href="/signup?role=creator" className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-accent-deep)]">Join as a Creator <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
          </div>
        )}
        {search && <button type="button" onClick={() => { setSearch(""); jumpTo("rankings"); }} className="mt-4 text-sm font-medium text-[var(--color-accent)] underline-offset-4 hover:underline">Clear search</button>}
      </div>
    </section>
  );
}
