"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

interface ScrollRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export default function ScrollReveal({
  children,
  className = "",
  delay = 0,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  // Keep content readable even if the observer fails after hydration.
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const currentRef = ref.current;
    if (!currentRef) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined") {
      return;
    }

    let observer: IntersectionObserver;
    try {
      observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry) return;
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(currentRef);
          } else {
            setIsVisible(false);
          }
        },
        {
          threshold: 0.1,
          rootMargin: "0px 0px -40px 0px",
        }
      );

      observer.observe(currentRef);
    } catch {
      // Reveal enhancement is optional; a failed observer must never hide content.
      return;
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: delay ? `${delay}ms` : undefined,
      }}
      className={`transition-[opacity,transform] duration-500 ease-out motion-reduce:!transition-none motion-reduce:!transform-none motion-reduce:!opacity-100 ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-100 translate-y-6"
      } ${className}`}
    >
      {children}
    </div>
  );
}
