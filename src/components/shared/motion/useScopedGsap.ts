"use client";

import { gsap } from "gsap";
import { useEffect, type RefObject } from "react";

/** Runs GSAP inside a component-owned context and reverts it on unmount. */
export function useScopedGsap<T extends HTMLElement>(
  scopeRef: RefObject<T | null>,
  setup: (scope: T) => void
) {
  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const context = gsap.context(() => setup(scope), scope);
    return () => context.revert();
  }, [scopeRef, setup]);
}
