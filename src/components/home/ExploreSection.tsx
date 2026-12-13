"use client";

import Link from "next/link";
import { Activity, Users, ShieldCheck, Trophy, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

interface Feature {
  id: string;
  number: string;
  label: string;
  title: string;
  summary: string;
  details: string[];
  icon: React.ReactNode;
}

const FEATURES: Feature[] = [
  {
    id: "discovery",
    number: "01",
    label: "Discovery",
    title: "Creator Discovery",
    summary: "Find creators by niche and review the profile and performance details available to you.",
    details: [
      "Filter by Fashion, Tech, Gaming, Fitness, and Lifestyle",
      "Clear unavailable states for metrics that are not present",
      "One-click collaboration invitations",
    ],
    icon: <Activity className="w-5 h-5" />,
  },
  {
    id: "rankings",
    number: "02",
    label: "Leaderboards",
    title: "Live Rankings",
    summary: "Compare eligible creators using synchronized metrics, with provisional positions when a cohort is not yet available.",
    details: [
      "Ranking states that distinguish provisional and comparative results",
      "Niche-specific top creator filters",
      "Follower and growth data shown when available",
    ],
    icon: <Users className="w-5 h-5" />,
  },
  {
    id: "campaigns",
    number: "03",
    label: "Opportunities",
    title: "Brand Campaigns",
    summary: "Curated campaign briefs published by verified brands with transparent budgets and deliverables.",
    details: [
      "Clear budget ranges and transparent pay",
      "Explicit deliverable expectations (Reels, Stories, Posts)",
      "Instant application submission for creators",
    ],
    icon: <ShieldCheck className="w-5 h-5" />,
  },
  {
    id: "invitations",
    number: "05",
    label: "Two-Way",
    title: "Collaboration Invitations",
    summary: "Seamless two-way matchmaking: brands can invite creators directly, and creators can pitch brand campaigns.",
    details: [
      "Direct brand-to-creator invitations",
      "Custom pitches and portfolio sharing",
      "Accept, negotiate, or decline requests with a click",
    ],
    icon: <ArrowRight className="w-5 h-5" />,
  },
];

export default function ExploreSection() {
  return (
    <section
      id="explore"
      className="relative scroll-mt-20 overflow-hidden border-y border-[var(--color-rule)] bg-white px-5 py-16 sm:px-8 sm:py-20 lg:px-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-1/3 h-96 w-96 rounded-full bg-[#f1edfb] blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 bottom-10 h-80 w-80 rounded-full bg-[#f1edfb] blur-[120px]"
      />

      <div className="relative mx-auto max-w-7xl">
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
        >
          <div>
            <h2 className="flex items-center gap-2 text-2xl font-display font-semibold tracking-tight text-[var(--color-ink)]">
              <Trophy className="w-5 h-5 text-[#7545ED]" />
              Explore Yinstatop
            </h2>
            <p className="mt-1 text-sm text-[#777187]">
              See how creator discovery, campaign briefs, and collaborations work together.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/creator/discover-campaigns"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-2.5 text-sm font-semibold text-[var(--color-accent)] shadow-sm transition hover:bg-[var(--color-paper-2)] hover:border-[var(--color-accent)]"
            >
              Explore Campaigns
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {FEATURES.map((feature, index) => (
            <motion.div
              key={feature.id}
              id={feature.id === "campaigns" ? "campaigns" : undefined}
              className="group flex flex-col gap-3 rounded-2xl border border-[var(--color-rule)] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-rule-2)] hover:shadow-[var(--shadow-card)]"
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.08 }}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)] font-semibold text-sm">
                  {feature.icon}
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-accent-soft)] text-[var(--color-accent)] font-bold text-xs">
                  {feature.number}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent)]">
                  {feature.label}
                </span>
                <h3 className="mt-2 text-xl font-bold text-[var(--color-ink)]">
                  {feature.title}
                </h3>
                <p className="text-sm text-[#777187] line-clamp-2">
                  {feature.summary}
                </p>
              </div>

              <ul className="mt-4 space-y-2 text-xs text-[var(--color-muted)]">
                {feature.details.map((detail, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="text-[var(--color-accent)]">✓</span>
                    {detail}
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex items-center gap-2 text-xs font-medium text-[var(--color-accent)] hover:text-[var(--color-accent-deep)]">
                <span>Learn more</span>
                <span className="transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[var(--color-accent)]">→</span>
              </div>
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4 }}
          className="sm:col-span-2 lg:col-span-1"
        >
          <div className="flex h-full flex-col justify-between rounded-2xl border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)] font-semibold text-xs">
                <span className="text-[10px]">💡</span>
              </div>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-accent-soft)] text-[var(--color-accent)] font-semibold text-xs">
                <span className="text-[10px]">💡</span>
              </div>
            </div>
            <div className="mt-4">
              <h4 className="text-base font-bold text-[var(--color-ink)]">
                Try Creator &amp; Campaign Discovery
              </h4>
              <p className="mt-1 text-sm text-[var(--color-muted)]">
                Browse and compare creators and campaigns side by side.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {[
                { label: "Fashion", icon: "👗" },
                { label: "Tech", icon: "💻" },
                { label: "Fitness", icon: "💪" },
                { label: "Food", icon: "🍕" },
                { label: "Travel", icon: "✈️" },
                { label: "Gaming", icon: "🎮" },
              ].map((chip, i) => (
                <span
                  key={i}
                  className="flex items-center gap-1 rounded-md border border-[var(--color-rule)] px-2 py-1 text-xs font-medium text-[var(--color-muted)] hover:bg-[var(--color-accent-soft)] hover:text-[var(--color-accent)] transition-colors"
                >
                  <span>{chip.icon}</span>
                  {chip.label}
                </span>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
