"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, LogOut, Menu, Search, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import Modal from "@/components/shared/Modal";
import SafeAvatar from "@/components/shared/SafeAvatar";
import SearchInput from "@/components/shared/SearchInput";
import { MOTION } from "@/lib/motion";

type DashboardRole = "creator" | "brand";

type DashboardHeaderProps = {
  role: DashboardRole;
  name: string;
  email: string;
  avatarUrl?: string | null;
  profileHref: string;
  onMenuToggle: () => void;
};

const DASHBOARD_LINKS: Record<DashboardRole, Array<{ label: string; href: string }>> = {
  creator: [
    { label: "Overview", href: "/dashboard/creator" },
    { label: "Rankings", href: "/dashboard/creator/rankings" },
    { label: "Discover campaigns", href: "/dashboard/creator/discover-campaigns" },
    { label: "My applications", href: "/dashboard/creator/my-applications" },
    { label: "Messages", href: "/dashboard/creator/messages" },
    { label: "Portfolio", href: "/dashboard/creator/portfolio" },
    { label: "Analytics", href: "/dashboard/creator/analytics" },
    { label: "Profile", href: "/dashboard/creator/profile" },
    { label: "Settings", href: "/dashboard/creator/settings" },
  ],
  brand: [
    { label: "Overview", href: "/dashboard/brand" },
    { label: "Campaigns", href: "/dashboard/brand/campaigns" },
    { label: "Creator rankings", href: "/dashboard/brand/rankings" },
    { label: "Discover creators", href: "/dashboard/brand/discover-creators" },
    { label: "Applications", href: "/dashboard/brand/applications" },
    { label: "Collaborations", href: "/dashboard/brand/collaborations" },
    { label: "Messages", href: "/dashboard/brand/messages" },
    { label: "Analytics", href: "/dashboard/brand/analytics" },
    { label: "Billing", href: "/dashboard/brand/billing" },
    { label: "Profile", href: "/dashboard/brand/profile" },
    { label: "Settings", href: "/dashboard/brand/settings" },
  ],
};

export default function DashboardHeader({ role, name, email, avatarUrl, profileHref, onMenuToggle }: DashboardHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const reduceMotion = useReducedMotion();
  const { logout } = useAuth();
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const items = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return DASHBOARD_LINKS[role].filter((item) => !normalized || item.label.toLowerCase().includes(normalized));
  }, [query, role]);

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
  };

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const closeOnOutsideClick = (event: MouseEvent) => {
      if (event.target instanceof Node && !profileMenuRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [profileOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-3 border-b border-[var(--color-rule)] bg-white/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button type="button" onClick={onMenuToggle} aria-label="Open dashboard navigation" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--color-ink-2)] transition-colors hover:bg-[var(--color-paper-2)] lg:hidden">
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex h-10 w-full max-w-md min-w-0 items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 text-left text-sm text-[var(--color-muted)] transition-colors hover:border-[var(--color-rule-2)] hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
        >
          <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Search dashboard pages</span>
          <kbd className="ml-auto hidden rounded border border-[var(--color-rule)] bg-[var(--color-paper)] px-1.5 py-0.5 text-[10px] text-[var(--color-muted)] sm:inline">Ctrl K</kbd>
        </button>
      </div>

      <div ref={profileMenuRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setProfileOpen((current) => !current)}
          aria-expanded={profileOpen}
          aria-label={`Open ${role} account menu`}
          className="flex items-center gap-2 rounded-xl p-1.5 text-left transition-colors hover:bg-[var(--color-paper-2)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus)]"
        >
          <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-[var(--color-rule)] bg-[var(--color-accent-soft)] text-sm font-semibold text-[var(--color-accent-deep)]">
            {avatarUrl ? <SafeAvatar src={avatarUrl} alt={`${name} profile`} width={36} height={36} className="h-full w-full object-cover" /> : name.trim().charAt(0).toUpperCase() || <UserRound className="h-4 w-4" aria-hidden="true" />}
          </span>
          <span className="hidden max-w-48 sm:block">
            <span className="block truncate text-sm font-semibold leading-5 text-[var(--color-ink)]">{name}</span>
            <span className="block truncate text-xs leading-4 text-[var(--color-muted)]">{role === "brand" ? "Brand workspace" : email}</span>
          </span>
          <ChevronDown aria-hidden="true" className="hidden h-4 w-4 text-[var(--color-muted)] sm:block" />
        </button>
        <AnimatePresence>
          {profileOpen && (
            <motion.div
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: reduceMotion ? 0 : MOTION.duration.interaction }}
              className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] p-2 shadow-xl"
            >
              <Link href={profileHref} onClick={() => setProfileOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]">View profile</Link>
              <Link href={`/dashboard/${role}/settings`} onClick={() => setProfileOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]">Account settings</Link>
              <button type="button" onClick={handleLogout} className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-[var(--color-rule)] px-3 py-2.5 text-left text-sm text-[var(--color-error)] hover:bg-[var(--color-error)]/10">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Modal open={searchOpen} title="Search dashboard" description="Jump directly to a page in your workspace." onClose={closeSearch}>
        <SearchInput value={query} onChange={setQuery} placeholder="Search pages" label="Search dashboard pages" />
        <nav aria-label="Dashboard search results" className="mt-3 max-h-72 overflow-y-auto">
          {items.length ? items.map((item) => (
            <Link key={item.href} href={item.href} onClick={closeSearch} className="block rounded-lg px-3 py-2.5 text-sm text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-accent)]">{item.label}</Link>
          )) : <p className="px-3 py-5 text-center text-sm text-[var(--color-muted)]">No matching dashboard pages.</p>}
        </nav>
      </Modal>
    </header>
  );
}
