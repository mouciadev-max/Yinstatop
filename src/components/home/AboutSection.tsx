"use client";

import Link from "next/link";
import { ShieldCheck, Sparkles, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

interface CreatorBenefit {
  title: string;
  desc: string;
}

interface BrandBenefit {
  title: string;
  desc: string;
}

const creatorBenefits: CreatorBenefit[] = [
  {
    title: "Verified Leaderboard Ranking",
    desc: "Get ranked based on verified performance, followers, and authentic audience engagement.",
  },
  {
    title: "Direct Brand Partnerships",
    desc: "Receive direct invitations and pitch your concepts to brands without agency intermediaries.",
  },
  {
    title: "Transparent Compensation",
    desc: "View guaranteed budget ranges upfront and ensure fair pay for every reel, story, and post.",
  },
  {
    title: "Unified Collaboration Hub",
    desc: "Track active proposals, deliverables, deadlines, and messages in a single organized workspace.",
  },
];

const brandBenefits: BrandBenefit[] = [
  {
    title: "Data-Driven Talent Discovery",
    desc: "Filter through verified creator profiles with accurate follower counts and growth metrics.",
  },
  {
    title: "Targeted Campaign Briefs",
    desc: "Create and publish tailored campaigns targeting specific categories like fashion, tech, or fitness.",
  },
  {
    title: "Measurable ROI & Quality",
    desc: "Partner with creators who produce high-quality authentic content tailored to your target audience.",
  },
  {
    title: "Streamlined Contracting",
    desc: "Send custom invitations, agree on deliverables, and manage two-way communications effortlessly.",
  },
];

const stats = [
  { value: "Discover", label: "Creators by niche" },
  { value: "Compare", label: "Audience signals" },
  { value: "Explore", label: "Campaign briefs" },
  { value: "Connect", label: "With brands directly" },
];

export default function AboutSection() {
  return (
    <section
      id="about"
      className="relative scroll-mt-20 overflow-hidden bg-[var(--background)] px-5 py-16 sm:px-8 sm:py-20 lg:px-10 lg:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 top-1/4 h-80 w-80 rounded-full bg-[#eee9fa] blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 bottom-20 h-80 w-80 rounded-full bg-[#eee9fa] blur-[110px]"
      />

      <div className="relative mx-auto max-w-7xl">
        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mx-auto max-w-3xl text-center"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-accent)] shadow-sm">
            <span aria-hidden="true">♥</span>
            Our Purpose
          </span>
          <h2 className="mt-6 text-3xl font-display font-extrabold tracking-tight text-[#171326] sm:text-4xl md:text-5xl">
            Empowering the next generation
            <br />
            <span className="inline-flex items-center gap-2 rounded-pill bg-[var(--color-accent-soft)] px-4 py-2 text-sm font-semibold text-[var(--color-accent)]">
              of creator partnerships
              <span aria-hidden="true">↗</span>
            </span>
          </h2>
          <p className="mt-5 text-sm text-[#777187] leading-7 text-[var(--color-muted)] sm:text-lg">
            Yinstatop is on a mission to democratize creator discovery and brand collaborations. We eliminate gatekeepers, providing transparency, verified rankings, and direct access.
          </p>
        </motion.div>

        <motion.div
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="mt-12 grid grid-cols-2 gap-4 rounded-2xl border border-[var(--color-rule)] bg-white p-6 sm:grid-cols-4 sm:p-8"
        >
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="text-2xl font-display font-extrabold text-[#171326]">
                {stat.value}
              </p>
              <p className="mt-1 text-xs font-semibold text-[var(--color-muted)] sm:text-sm">
                {stat.label}
              </p>
            </div>
          ))}
        </motion.div>

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
            className="flex h-full flex-col justify-between rounded-2xl border border-[var(--color-rule)] bg-white p-6 transition-shadow hover:shadow-[var(--shadow-card)] sm:p-8"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-accent-soft)] text-[var(--color-accent)] font-semibold text-sm">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent)]">
                  For Creators
                </span>
                <h3 className="text-xl font-bold text-[var(--color-ink)] sm:text-2xl">
                  Turn influence into career momentum
                </h3>
              </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-[var(--color-muted)]">
              Whether you&apos;re an emerging talent or an established creator, Yinstatop gives you visibility to high-caliber brands that respect your creative vision.
            </p>

            <div className="mt-8 space-y-4">
              {creatorBenefits.map((item) => (
                <div key={item.title} className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 transition hover:border-[var(--color-accent)]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent)]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#777187]">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-4">
              <Link
                href="/signup?role=creator"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-sm font-semibold text-[#7545ED] shadow-sm transition hover:bg-[var(--color-accent-soft)] hover:border-[var(--color-accent)]"
              >
                Join as Creator
                <ArrowRight className="w-4 h-5" />
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="flex h-full flex-col justify-between rounded-2xl border border-[var(--color-rule)] bg-white p-6 transition-shadow hover:shadow-[var(--shadow-card)]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)] font-semibold text-sm">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--color-accent)]">
                  For Brands
                </span>
                <h3 className="text-xl font-bold text-[var(--color-ink)] sm:text-2xl">
                  Run impactful, authentic campaigns
                </h3>
              </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-[var(--color-muted)]">
              Connect with creators who align with your brand values and audience.
            </p>

            <div className="mt-8 space-y-4">
              {brandBenefits.map((item) => (
                <div key={item.title} className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4 transition hover:border-[var(--color-accent)]">
                  <h4 className="font-semibold text-[var(--color-ink)]">
                    {item.title}
                  </h4>
                  <p className="text-xs text-[#777187]">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 pt-4">
              <Link
                href="/signup?role=brand"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[#19152a] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-violet-900"
              >
                Register as Brand
                <span aria-hidden="true">↗</span>
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
