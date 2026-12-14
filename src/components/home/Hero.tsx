"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  Search,
  UsersRound,
} from "lucide-react";
import { gsap } from "gsap";
import { useScopedGsap } from "@/components/shared/motion/useScopedGsap";
import { MOTION } from "@/lib/motion";

const popularNiches = ["Fashion", "Technology", "Fitness", "Food", "Travel"];

const workflow = [
  {
    title: "Search by niche",
    detail: "Find creators by name or the topics they cover.",
    icon: UsersRound,
  },
  {
    title: "Review Instagram data",
    detail: "See verified followers and engagement when creators choose to share them.",
    icon: BarChart3,
  },
  {
    title: "Find campaign opportunities",
    detail: "Read briefs, apply to campaigns, and keep conversations in your workspace.",
    icon: BriefcaseBusiness,
  },
];

export default function Hero() {
  const [search, setSearch] = useState("");
  const heroRef = useRef<HTMLElement>(null);

  const animateHero = useCallback((scope: HTMLElement) => {
    const items = scope.querySelectorAll<HTMLElement>("[data-hero-motion]");
    gsap.from(items, {
      y: 12,
      duration: MOTION.duration.entrance,
      ease: "power3.out",
      stagger: MOTION.stagger,
      clearProps: "opacity,visibility,transform",
    });
  }, []);
  useScopedGsap(heroRef, animateHero);

  function showResults(term: string) {
    const url = new URL(window.location.href);
    const query = term.trim();
    if (query) url.searchParams.set("creator", query);
    else url.searchParams.delete("creator");
    url.hash = "rankings";
    window.history.replaceState(null, "", url);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
    document.getElementById("rankings")?.scrollIntoView({ behavior, block: "start" });
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    showResults(search);
  }

  function selectNiche(niche: string) {
    setSearch(niche);
    showResults(niche);
  }

  return (
    <section
      ref={heroRef}
      id="home"
      className="marketing-section relative isolate scroll-mt-20 overflow-hidden bg-white"
    >
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-20 lg:px-10 lg:py-24">
        <div className="mx-auto w-full min-w-0 max-w-2xl lg:mx-0">
          <p data-hero-motion className="eyebrow mb-5 border-l-2 border-[var(--color-accent)] pl-3">The creator marketplace</p>

          <h1 data-hero-motion className="max-w-[15ch] text-[clamp(2rem,9vw,2.5rem)] font-semibold leading-[1.02] tracking-[-0.055em] text-[var(--color-ink)] sm:max-w-[12ch] sm:text-[clamp(2.8rem,6.4vw,4.5rem)]">
            Find creators for your next campaign.
          </h1>

          <p data-hero-motion className="mt-5 max-w-lg text-base leading-7 text-[var(--color-muted)] sm:text-lg sm:leading-8">
            Browse creator profiles and the Instagram metrics they share, or find a brand campaign that fits your work.
          </p>

          <form data-hero-motion onSubmit={handleSearch} className="mt-7 flex w-full max-w-xl flex-col gap-2 sm:flex-row">
            <label className="flex min-w-0 flex-1 items-center gap-3 rounded-lg border border-[var(--color-rule-2)] px-3 focus-within:border-[var(--color-focus)] focus-within:ring-1 focus-within:ring-[var(--color-focus)]">
              <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--color-accent)]" />
              <span className="sr-only">Search creators and niches</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search names or niches"
                className="h-12 min-w-0 flex-1 bg-transparent text-sm text-[var(--color-ink)] outline-none placeholder:text-[var(--color-muted)] sm:text-base"
              />
            </label>
            <button type="submit" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--color-accent)] px-5 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-deep)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2">
              Search creators <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </button>
          </form>

          <div data-hero-motion className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-muted)]">
            <span className="mr-1 font-medium">Explore by niche</span>
            {popularNiches.map((niche) => (
              <button key={niche} type="button" onClick={() => selectNiche(niche)} className="min-h-8 font-medium text-[var(--color-ink-2)] underline decoration-[var(--color-rule-2)] underline-offset-4 hover:text-[var(--color-accent)]">
                {niche}
              </button>
            ))}
          </div>

          <div data-hero-motion className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm font-semibold">
            <Link href="/signup?role=creator" className="inline-flex min-h-10 items-center gap-2 text-[var(--color-accent)] hover:underline">
              Join as a creator <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link href="/signup?role=brand" className="inline-flex min-h-10 items-center gap-2 text-[var(--color-accent)] hover:underline">
              Join as a brand <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>

        </div>

        <div data-hero-motion className="w-full min-w-0 border-t-2 border-[var(--color-ink)] bg-[var(--color-paper-2)] px-5 py-6 sm:px-8">
          <h2 className="text-xl font-semibold tracking-[var(--tracking-display)] text-[var(--color-ink)]">From discovery to outreach</h2>
          <ul className="mt-4 divide-y divide-[var(--color-rule-2)] border-y border-[var(--color-rule-2)]">
            {workflow.map(({ title, detail, icon: Icon }) => (
              <li key={title} className="flex items-start gap-3 py-4">
                <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-accent)]" />
                <div>
                  <p className="text-sm font-semibold text-[var(--color-ink)]">{title}</p>
                  <p className="mt-1 text-sm leading-5 text-[var(--color-muted)]">{detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <nav aria-label="Marketplace sections" className="mt-3 flex flex-wrap gap-x-5 text-sm font-semibold text-[var(--color-accent)]">
            <Link href="#rankings" className="inline-flex min-h-10 items-center gap-2 hover:underline">
              Creator rankings <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link href="#campaigns" className="inline-flex min-h-10 items-center gap-2 hover:underline">
              Explore campaigns <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </div>
    </section>
  );
}
