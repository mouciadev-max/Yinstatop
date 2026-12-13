"use client";

import Link from "next/link";
import { ArrowUpRight, Activity } from "lucide-react";
import { motion } from "framer-motion";

interface ActivityItem {
  title: string;
  description: string;
  time: string;
  icon: React.ReactNode;
  type: "ranking" | "application" | "message" | "milestone";
}

const ACTIVITY_CONFIG: Record<ActivityItem["type"], { color: string; bg: string }> = {
  ranking: { color: "var(--color-accent)", bg: "var(--color-accent-soft)" },
  application: { color: "var(--color-success)", bg: "var(--color-success)/10" },
  message: { color: "var(--color-accent)", bg: "var(--color-accent-soft)" },
  milestone: { color: "var(--color-accent-deep)", bg: "var(--color-accent-soft)" },
};

export default function RecentActivity() {
  const activities: ActivityItem[] = [];

  return (
    <section className="rounded-2xl border border-[var(--color-rule)] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--color-ink)]">
          <Activity className="w-4 h-4 text-[var(--color-accent)]" />
            Recent activity
          </h2>
          <p className="mt-1 text-xs text-[var(--color-muted)]">Applications and profile updates.</p>
        </div>
        <Link
          href="/dashboard/creator/discover-campaigns"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-accent)] hover:text-[var(--color-accent-deep)]"
        >
          Explore campaigns
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="space-y-4">
        {activities.length === 0 ? (
          <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-rule-2)] bg-[var(--background)] px-6 py-7 text-center">
            <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-white text-[var(--color-accent)] shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <p className="mb-1 text-sm font-medium text-[var(--color-ink)]">
              No recent activity yet
            </p>
            <p className="max-w-xs text-xs leading-5 text-[var(--color-muted)]">
              Updates will appear here as you apply to campaigns and use your workspace.
            </p>
          </div>
        ) : (
          activities.map((activity, index) => {
            const config = ACTIVITY_CONFIG[activity.type];
            return (
              <motion.div
                key={index}
                initial={false}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                className="flex items-start gap-3 p-3 rounded-card hover:bg-[var(--color-paper-2)] transition-colors cursor-pointer group"
              >
                <div className={`flex h-8 w-8 items-center justify-center rounded-pill bg-[var(--color-paper-2)] shrink-0 mt-0.5`}>
                  <Activity className="w-4 h-4" style={{ color: config.color }} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-sm font-semibold text-[var(--color-ink)] leading-tight">
                    {activity.title}
                  </p>
                  <p className="text-xs text-[var(--color-muted)] leading-tight">{activity.description}</p>
                </div>
                <span className="text-xs text-[var(--color-muted)]">{activity.time}</span>
              </motion.div>
            );
          })
        )}
      </div>
    </section>
  );
}
