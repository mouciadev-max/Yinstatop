"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  Check,
  Search,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from "lucide-react";
import { gsap } from "gsap";
import { useScopedGsap } from "@/components/shared/motion/useScopedGsap";
import { MOTION } from "@/lib/motion";

const popularNiches = ["Fashion", "Technology", "Fitness", "Food", "Travel"];

const workflow = [
  {
    number: "01",
    title: "Discover with context",
    detail: "Browse creator profiles by niche and audience signals.",
    icon: UsersRound,
  },
  {
    number: "02",
    title: "Compare what is available",
    detail: "Review verified metrics and clear data availability.",
    icon: BarChart3,
  },
  {
    number: "03",
    title: "Build a partnership",
    detail: "Explore campaigns and manage conversations in one place.",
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

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    window.dispatchEvent(new CustomEvent("creator-search", { detail: search.trim() }));
    document.getElementById("rankings")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function selectNiche(niche: string) {
    setSearch(niche);
    window.dispatchEvent(new CustomEvent("creator-search", { detail: niche }));
    document.getElementById("rankings")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function scrollToSection(event: React.MouseEvent<HTMLAnchorElement>, id: string) {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    window.history.pushState(null, "", `#${id}`);
  }

  return (
    <section
      ref={heroRef}
      id="home"
      className="relative isolate scroll-mt-20 overflow-hidden bg-[var(--background)]"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-40 -top-44 h-[36rem] w-[36rem] rounded-full bg-[#e8e0fb] opacity-70 blur-[100px]" />
        <div className="absolute -left-56 bottom-[-22rem] h-[36rem] w-[36rem] rounded-full bg-[#efebf8] blur-[100px]" />
      </div>

      <div className="mx-auto grid min-h-[660px] w-full max-w-7xl grid-cols-1 items-center gap-14 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16 lg:px-10 lg:py-24">
        <div className="mx-auto w-full min-w-0 max-w-2xl text-center lg:mx-0 lg:text-left">
          <div data-hero-motion className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--color-rule)] bg-white/80 px-3.5 py-2 text-xs font-medium text-[var(--color-muted)] shadow-sm">
            <span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
              <Sparkles aria-hidden="true" className="h-3 w-3" />
            </span>
            Creator partnerships, with more context
          </div>

          <h1 data-hero-motion className="text-balance text-[2.7rem] font-semibold leading-[1.03] tracking-[-0.06em] text-[var(--color-ink)] sm:text-6xl lg:text-[4.35rem]">
            Find the right creator.
            <span className="mt-2 block text-[var(--color-accent)]">Build a better partnership.</span>
          </h1>

          <p data-hero-motion className="mx-auto mt-6 max-w-xl text-base leading-7 text-[var(--color-muted)] sm:text-lg sm:leading-8 lg:mx-0">
            Explore creator profiles, understand the metrics that are available, and find campaigns that fit. Yinstatop brings discovery and collaboration into one clear workspace.
          </p>

          <form data-hero-motion onSubmit={handleSearch} className="mt-8 flex w-full max-w-2xl flex-col gap-2 rounded-2xl border border-[var(--color-rule)] bg-white p-2 shadow-[0_20px_80px_-48px_rgba(47,32,88,.28)] sm:flex-row sm:items-center sm:rounded-full sm:pl-5">
            <label className="flex min-w-0 flex-1 items-center gap-3 px-3 sm:px-0">
              <Search aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--color-accent)]" />
              <span className="sr-only">Search creators and niches</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search creators, niches, or platforms"
                className="h-12 min-w-0 flex-1 bg-transparent text-sm text-[var(--color-ink)] outline-none placeholder:text-[var(--color-muted)] sm:text-base"
              />
            </label>
            <button type="submit" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-6 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-deep)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent)] focus-visible:ring-offset-2 sm:rounded-full">
              Explore creators <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </button>
          </form>

          <div data-hero-motion className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-[var(--color-muted)] lg:justify-start">
            <span className="mr-1 font-medium">Explore by niche</span>
            {popularNiches.map((niche) => (
              <button key={niche} type="button" onClick={() => selectNiche(niche)} className="rounded-full border border-[var(--color-rule)] bg-white/70 px-3 py-1.5 font-medium text-[var(--color-ink-2)] transition hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]">
                {niche}
              </button>
            ))}
          </div>

          <div data-hero-motion className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <Link href="/signup?role=creator" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-ink)] px-6 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-deep)] sm:w-auto">
              Join as a creator <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link href="/signup?role=brand" className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-6 text-sm font-semibold text-[var(--color-ink-2)] transition hover:border-[var(--color-rule-2)] hover:bg-[var(--color-paper-2)] sm:w-auto">
              Find creators for your brand
            </Link>
          </div>

          <div data-hero-motion className="mt-4 flex flex-col gap-3 sm:flex-row lg:justify-start">
            <Link href="#rankings" onClick={(event) => scrollToSection(event, "rankings")} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--color-accent)] px-5 text-sm font-semibold text-white transition hover:bg-[var(--color-accent-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:ring-offset-2">
              Explore Rankings <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link href="#campaigns" onClick={(event) => scrollToSection(event, "campaigns")} className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-5 text-sm font-semibold text-[var(--color-ink-2)] transition hover:border-[var(--color-rule-2)] hover:bg-[var(--color-paper-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)] focus-visible:ring-offset-2">
              Explore Campaigns <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>

          <p className="mt-5 inline-flex items-center gap-2 text-xs text-[var(--color-muted)]">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-emerald-700" />
            Clear profile details and available performance signals.
          </p>
        </div>

        <div data-hero-motion className="relative mx-auto w-full min-w-0 max-w-xl lg:max-w-none">
          <div className="surface-card relative overflow-hidden p-5 sm:p-7">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--color-rule)] pb-5">
              <div>
                <p className="eyebrow">The Yinstatop workspace</p>
                <h2 className="mt-2 text-xl font-semibold tracking-[-0.035em] text-[var(--color-ink)] sm:text-2xl">A clearer path from search to partnership</h2>
              </div>
              <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
                <Sparkles className="h-5 w-5" />
              </span>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-[var(--color-rule)] bg-[var(--background)]">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--color-rule)] bg-white px-4 py-3.5">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)]"><UsersRound className="h-4 w-4" /></span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--color-ink)]">Creator discovery</p>
                    <p className="truncate text-xs text-[var(--color-muted)]">Search profiles and campaign fit</p>
                  </div>
                </div>
                <span className="rounded-full border border-[var(--color-rule)] bg-[var(--background)] px-2.5 py-1 text-[10px] font-semibold text-[var(--color-muted)]">Workspace preview</span>
              </div>

              <div className="space-y-2.5 p-3 sm:p-4">
                {workflow.map(({ number, title, detail, icon: Icon }) => (
                  <div key={number} className="group flex items-center gap-3.5 rounded-xl border border-transparent bg-white px-3.5 py-3 transition hover:border-[var(--color-rule)] hover:shadow-sm sm:px-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)] transition group-hover:bg-[var(--color-accent)] group-hover:text-white">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--color-ink)]">{title}</p>
                      <p className="mt-0.5 text-xs leading-5 text-[var(--color-muted)]">{detail}</p>
                    </div>
                    <span className="hidden text-[11px] font-semibold tabular-nums text-[#aaa6b3] sm:block">{number}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-2 border-t border-[var(--color-rule)] bg-white px-4 py-3 text-xs text-[var(--color-muted)]">
                <Check aria-hidden="true" className="h-4 w-4 text-emerald-700" />
                Metrics are shown only when available and authorized.
              </div>
            </div>

            <Link href="#rankings" onClick={(event) => scrollToSection(event, "rankings")} className="mt-4 flex items-center justify-between rounded-xl px-2 py-2 text-sm font-semibold text-[var(--color-accent)] transition hover:text-[var(--color-accent-deep)]">
              Browse creator rankings <ArrowDown aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
