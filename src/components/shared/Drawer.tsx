"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { MOTION } from "@/lib/motion";

type DrawerProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  side?: "left" | "right";
  className?: string;
};

export default function Drawer({ open, title, onClose, children, side = "right", className = "" }: DrawerProps) {
  const panelRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const titleId = `${useId()}-drawer-title`;

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.querySelector<HTMLElement>("button:not([disabled]), a[href], input:not([disabled])")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])")];
      if (!items.length) return;
      if (event.shiftKey && document.activeElement === items[0]) {
        event.preventDefault();
        items[items.length - 1].focus();
      } else if (!event.shiftKey && document.activeElement === items[items.length - 1]) {
        event.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open, onClose]);

  const offscreen = side === "right" ? "100%" : "-100%";
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[var(--z-modal)]">
          <motion.button type="button" aria-label="Close drawer" onClick={onClose} initial={false} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduceMotion ? 0 : MOTION.duration.interaction }} className="absolute inset-0 bg-[var(--color-ink)]/35" />
          <motion.aside
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={false}
            animate={{ x: 0 }}
            exit={{ x: offscreen }}
            transition={reduceMotion ? { duration: 0 } : { duration: MOTION.duration.entrance, ease: [...MOTION.ease] }}
            className={`absolute inset-y-0 ${side === "right" ? "right-0" : "left-0"} flex w-[min(28rem,100vw)] flex-col border-[var(--color-rule)] bg-[var(--color-paper)] shadow-2xl ${side === "right" ? "border-l" : "border-r"} ${className}`}
          >
            <header className="flex items-center justify-between border-b border-[var(--color-rule)] px-5 py-4">
              <h2 id={titleId} className="text-base font-semibold text-[var(--color-ink)]">{title}</h2>
              <button type="button" onClick={onClose} aria-label="Close drawer" className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--color-muted)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
