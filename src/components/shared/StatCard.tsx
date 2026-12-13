"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MOTION } from "@/lib/motion";

interface StatCardProps {
  title: string;
  value: string | number;
  label?: string;
  change?: string;
  changePositive?: boolean;
  icon: React.ReactNode;
}

export default function StatCard({
  title,
  value,
  label,
  change,
  changePositive,
  icon,
}: StatCardProps) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      whileHover={reduceMotion ? undefined : { y: -3 }}
      transition={{ duration: MOTION.duration.interaction, ease: [...MOTION.ease] }}
      className="group relative flex h-full flex-col overflow-hidden rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--color-rule-2)] hover:shadow-lg motion-reduce:transition-none"
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--color-accent)]/40 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-[var(--color-muted)]">
          {title}
        </p>
        <div aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)] transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none">
          {icon}
        </div>
      </div>
      <div className="min-w-0">
        <span className="block truncate text-[1.7rem] font-display font-semibold tracking-[-0.045em] text-[var(--color-ink)]">
          {value}
        </span>
        {label && <span className="mt-1 block text-xs leading-5 text-[var(--color-muted)]">{label}</span>}
      </div>
      {change !== undefined && (
        <span className={`inline-flex items-center gap-1 text-xs font-semibold mt-auto pt-2 ${
          changePositive ? "text-[var(--color-success)]" : "text-[var(--color-error)]"
        }`}>
          {change}
        </span>
      )}
    </motion.div>
  );
}
