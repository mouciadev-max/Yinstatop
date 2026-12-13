"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { MOTION } from "@/lib/motion";

interface WelcomeSectionProps {
  name: string;
}

export default function WelcomeSection({ name }: WelcomeSectionProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : MOTION.duration.entrance }}
      className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
    >
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : MOTION.duration.entrance, delay: reduceMotion ? 0 : MOTION.stagger }}
        className="min-w-0 flex-1 space-y-2"
      >
        <p className="eyebrow">Creator workspace</p>
        <h1 className="text-3xl font-display font-semibold tracking-[-0.05em] text-[var(--color-ink)] sm:text-4xl">
          Overview
        </h1>
        <p className="max-w-lg text-sm leading-6 text-[var(--color-muted)]">
          {name ? `Profile and performance summary for ${name}.` : "Profile and performance summary."}
        </p>
      </motion.div>

      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : MOTION.duration.entrance, delay: reduceMotion ? 0 : MOTION.stagger * 2 }}
        className="flex flex-wrap items-center gap-2.5"
      >
        <Link
          href="/dashboard/creator/rankings"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-sm font-display font-semibold text-[var(--color-ink-2)] transition-colors duration-200 hover:border-[var(--color-rule-2)] hover:bg-[var(--color-paper-2)] active:bg-[var(--color-paper-2)]"
        >
          Explore Rankings
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        <Link
          href="/dashboard/creator/profile"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 py-2.5 text-sm font-display font-semibold text-[var(--color-accent-ink)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--color-accent-deep)] hover:shadow-md active:bg-[var(--color-accent-deep)]"
        >
          View Profile
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </motion.div>
    </motion.div>
  );
}
