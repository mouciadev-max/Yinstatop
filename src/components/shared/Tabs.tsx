"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRef, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { MOTION } from "@/lib/motion";

type TabOption = { value: string; label: string; count?: number };

type TabsProps = {
  label: string;
  value: string;
  options: TabOption[];
  onChange: (value: string) => void;
  className?: string;
};

export default function Tabs({ label, value, options, onChange, className = "" }: TabsProps) {
  const reduceMotion = useReducedMotion();
  const buttonsRef = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % options.length;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + options.length) % options.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = options.length - 1;
    if (nextIndex !== null) {
      event.preventDefault();
      onChange(options[nextIndex].value);
      buttonsRef.current[nextIndex]?.focus();
    }
  };

  return (
    <div role="tablist" aria-label={label} className={`flex max-w-full gap-1 overflow-x-auto rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-1 ${className}`}>
      {options.map((option, index) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            ref={(node) => { buttonsRef.current[index] = node; }}
            type="button"
            role="tab"
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={`relative inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] ${selected ? "text-[var(--color-accent-deep)]" : "text-[var(--color-muted)] hover:text-[var(--color-ink)]"}`}
          >
            {selected && <motion.span layoutId={`tab-indicator-${label}`} aria-hidden="true" transition={reduceMotion ? { duration: 0 } : { duration: MOTION.duration.interaction, ease: [...MOTION.ease] }} className="absolute inset-0 rounded-lg bg-[var(--color-paper)] shadow-sm" />}
            <span className="relative">{option.label}</span>
            {option.count !== undefined && <span className={`relative rounded-full px-1.5 py-0.5 text-[10px] ${selected ? "bg-[var(--color-accent-soft)] text-[var(--color-accent)]" : "bg-white/70"}`}>{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
