"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowRight, Bell, ChevronDown, LogOut, Menu, Search, ShieldCheck, Users, Sparkles } from "lucide-react";

interface NavbarProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    creatorProfile?: {
      id: string;
      username: string | null;
      avatarUrl: string | null;
      displayName: string | null;
    } | null;
  } | null;
  onMenuToggle?: () => void;
}

export default function Navbar({ user, onMenuToggle }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const pathname = usePathname();

  function closeMenus() {
    setMobileOpen(false);
  }

  function handleNavClick(event: React.MouseEvent<HTMLAnchorElement>, sectionId: string) {
    closeMenus();
    if (pathname !== "/") return;

    event.preventDefault();
    const element = document.getElementById(sectionId);
    if (!element) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
    window.history.pushState(null, "", `#${sectionId}`);
    setActiveSection(sectionId);
  }

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore errors
    }
    if (typeof window !== "undefined") {
      window.location.href = "/login";
    }
  };

  return (
    <header className="h-[72px] shrink-0 sticky top-0 z-30 flex items-center justify-between gap-4 px-6 lg:px-8 py-2 bg-[var(--color-paper)] border-b border-[var(--color-rule)]">
      {/* LEFT: Search */}
      <div className="relative flex w-full max-w-md items-center">
        {typeof window !== "undefined" && window.innerWidth < 768 && (
          <button
            onClick={onMenuToggle}
            className="mr-3 flex items-center justify-center w-8 h-8 rounded-lg text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)] transition-colors"
            aria-label="Toggle navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-muted)]" />
        <input
          type="search"
          value=""
          onChange={() => {}}
          placeholder="Search creators, campaigns, or niches..."
          className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-all placeholder:text-[var(--color-muted)]"
        />
      </div>

      {/* RIGHT: Profile */}
      <div className="flex items-center gap-3">
        <div className="relative">
          <Image
            src={user?.creatorProfile?.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(user?.creatorProfile?.displayName || user?.name || "Creator")}&background=F5F0FF&color=7545ED`}
            alt={`${user?.creatorProfile?.displayName || user?.name || "Creator"} profile`}
            width={32}
            height={32}
            className="h-10 w-10 rounded-full object-cover border border-[var(--color-rule)] shadow-sm"
            priority
          />
        </div>
        <div className="hidden sm:flex items-center gap-2">
<p className="text-sm font-semibold text-[var(--color-ink)]">
                {user?.creatorProfile?.displayName || user?.name || "Creator"}
              </p>
          {user?.creatorProfile?.username && (
            <p className="text-xs text-[var(--color-muted)]">@{user.creatorProfile.username}</p>
          )}
        </div>
        <button
          onClick={handleLogout}
          className="p-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] transition-colors"
          title="Sign out"
        >
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </header>
  );
}
