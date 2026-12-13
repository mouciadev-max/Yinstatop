"use client";

import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { motion } from "framer-motion";

interface ContentItem {
  id: string;
  mediaType: string | null;
  caption: string | null;
  permalink: string | null;
  publishedAt: Date | null;
  views: number | null;
  likes: number | null;
  comments: number | null;
  reach: number | null;
  shares: number | null;
  saves: number | null;
  totalInteractions: number | null;
}

function metric(value: number | null) {
  return value === null ? "Unavailable" : value.toLocaleString();
}

export default function TopContent({ items, connected }: { items: ContentItem[]; connected: boolean }) {
  return (
    <section className="rounded-2xl border border-[var(--color-rule)] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--color-ink)]">
          <Play className="w-4 h-4 text-[var(--color-accent)]" />
          Top Performing Content
        </h2>
        <Link
          href="/dashboard/creator/portfolio"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-accent)] hover:text-[var(--color-accent-deep)]"
        >
          View all
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide sm:pb-0">
        {items.length === 0 ? (
          <div className="flex min-h-44 w-full flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-rule-2)] bg-[var(--background)] px-6 py-8 text-center">
            <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-white text-[var(--color-accent)] shadow-sm">
              <Play className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-[var(--color-ink)] mb-1">{connected ? "No Instagram media synced yet" : "Instagram is not connected"}</p>
            <p className="text-xs text-[var(--color-muted)] max-w-xs">
              {connected ? "Sync your account to show performance from your authorized Instagram media." : "Connect Instagram to see authorized media performance here."}
            </p>
          </div>
        ) : (
          items.map((item) => (
            <motion.div
              key={item.id}
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              whileHover={{ y: -2 }}
              className="flex w-80 shrink-0 flex-col gap-3 overflow-hidden rounded-xl border border-[var(--color-rule)] bg-white p-4 transition-colors hover:border-[var(--color-rule-2)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-accent)]">Instagram · {item.mediaType ?? "Media"}</p>
                  <p className="mt-2 line-clamp-2 text-sm font-semibold text-[var(--color-ink)]">{item.caption?.trim() || "Instagram media"}</p>
                  <p className="mt-1 text-xs text-[var(--color-muted)]">{item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : "Publication date unavailable"}</p>
                </div>
                {item.permalink && <a href={item.permalink} target="_blank" rel="noreferrer" className="shrink-0 text-xs font-semibold text-[var(--color-accent)]">View</a>}
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[var(--color-rule)] pt-3 text-xs">
                {([ ["Likes", item.likes], ["Comments", item.comments], ["Reach", item.reach], ["Views", item.views], ["Shares", item.shares], ["Saves", item.saves], ["Interactions", item.totalInteractions] ] as Array<[string, number | null]>).map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-2"><dt className="text-[var(--color-muted)]">{label}</dt><dd className="font-medium text-[var(--color-ink)]">{metric(value)}</dd></div>
                ))}
              </dl>
            </motion.div>
          ))
        )}
      </div>
    </section>
  );
}
