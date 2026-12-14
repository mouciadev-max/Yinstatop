"use client";

import * as React from "react";
import { motion } from "framer-motion";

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
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="group flex h-full flex-col rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 transition-colors duration-150 hover:border-[var(--color-rule-2)] motion-reduce:transition-none sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-[var(--color-muted)]">
          {title}
        </p>
        <div aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--color-paper-2)] text-[var(--color-accent)]">
          {icon}
        </div>
      </div>
      <div className="min-w-0">
        <span className="block truncate text-[1.65rem] font-display font-semibold tracking-[-0.04em] text-[var(--color-ink)] tabular-nums">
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
