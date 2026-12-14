"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import type { Role } from "@prisma/client";
import PublicCreatorCard from "./PublicCreatorCard";
import type { PublicCreatorPreview } from "@/lib/public-homepage";
import { homepageLink } from "@/lib/public-homepage-rules";

export default function CreatorRankings({ creators, role }: { creators: PublicCreatorPreview[] | null; role: Role | null }) {
  const term = (useSearchParams().get("creator") ?? "").trim().toLowerCase();
  function clearSearch() {
    const url = new URL(window.location.href);
    url.searchParams.delete("creator");
    window.history.replaceState(null, "", url);
  }
  const visible = (creators ?? []).filter((creator) =>
    `${creator.displayName} ${creator.instagramUsername} ${creator.niche ?? ""}`.toLowerCase().includes(term),
  );

  return (
    <section id="rankings" aria-labelledby="public-rankings-title" className="scroll-mt-24 bg-[var(--background)] px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <h2 id="public-rankings-title" className="text-3xl font-semibold tracking-[-0.045em] text-[var(--color-ink)] sm:text-4xl">Creator rankings</h2>
        <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--color-muted)] sm:text-base">Creators who chose to publish their ranking and recent verified Instagram metrics.</p>
        {term && creators && <p role="status" className="mt-4 text-sm text-[var(--color-muted)]">{visible.length} {visible.length === 1 ? "match" : "matches"} in this preview. <button type="button" onClick={clearSearch} className="font-semibold text-[var(--color-accent)] underline">Clear search</button></p>}
        {visible.length ? (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {visible.map((creator) => <PublicCreatorCard key={creator.username} creator={creator} profileHref={homepageLink(`/creator-preview/${encodeURIComponent(creator.username)}`, role)} />)}
          </div>
        ) : (
          <div className="mt-8 rounded-xl border border-dashed border-[var(--color-rule-2)] bg-[var(--color-paper)] px-5 py-8">
            <h3 className="font-semibold">{creators === null ? "Rankings are temporarily unavailable" : term ? "No Creators match this search" : "No public rankings yet"}</h3>
            <p className="mt-2 text-sm text-[var(--color-muted)]">{creators === null ? "Reload this page to try again." : term ? "Try another name or niche." : "Creators appear when they opt in and have recent verified Instagram data."}</p>
          </div>
        )}
        <Link href={homepageLink("/dashboard/creator/rankings", role)} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-sm font-semibold text-[var(--color-ink-2)] hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]">View all rankings <ArrowRight aria-hidden="true" className="size-4" /></Link>
      </div>
    </section>
  );
}
