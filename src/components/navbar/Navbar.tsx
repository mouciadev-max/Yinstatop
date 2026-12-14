"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X, ArrowUpRight } from "lucide-react";

interface NavbarProps {
  user: { id: string; name: string; email: string; role: string } | null;
  onMenuToggle?: () => void;
}

const links = [
  { label: "Home", href: "/#home" },
  { label: "Rankings", href: "/#rankings" },
  { label: "Campaigns", href: "/#campaigns" },
  { label: "Explore", href: "/#explore" },
  { label: "About", href: "/#about" },
];

export default function Navbar({ user }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const close = () => setMobileOpen(false);

  return (
    <header className="public-nav sticky top-0 z-40 border-b border-[var(--color-rule)] bg-white">
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
        <Link href="/#home" aria-label="Yinstatop home" onClick={close} className="shrink-0">
          <Image src="/images/yinstatop-logo.png" alt="Yinstatop" width={180} height={52} priority unoptimized className="h-9 w-auto object-contain" />
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <Link key={link.label} href={link.href} className="text-[13px] font-medium text-[var(--color-ink-2)] transition-colors hover:text-[var(--color-accent)]">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-5 md:flex">
          {user ? (
            <Link href={user.role === "BRAND" ? "/dashboard/brand" : "/dashboard/creator"} className="text-sm font-semibold text-[var(--color-ink)] hover:text-[var(--color-accent)]">Open workspace</Link>
          ) : (
            <>
              <Link href="/login" className="text-sm font-medium text-[var(--color-ink-2)] hover:text-[var(--color-accent)]">Sign in</Link>
              <Link href="/signup" className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--color-accent)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-accent-deep)]">
                Get started <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </>
          )}
        </div>

        <button type="button" aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} onClick={() => setMobileOpen((open) => !open)} className="grid h-10 w-10 place-items-center rounded-lg border border-[var(--color-rule)] text-[var(--color-ink)] md:hidden">
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <nav aria-label="Mobile navigation" className="border-t border-[var(--color-rule)] bg-white px-5 py-4 md:hidden">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-1">
            {links.map((link) => <Link key={link.label} href={link.href} onClick={close} className="rounded-lg px-3 py-3 text-sm font-medium text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]">{link.label}</Link>)}
            <div className="mt-2 flex gap-3 border-t border-[var(--color-rule)] pt-4">
              {user ? <Link href={user.role === "BRAND" ? "/dashboard/brand" : "/dashboard/creator"} onClick={close} className="flex-1 rounded-lg bg-[var(--color-accent)] px-4 py-3 text-center text-sm font-semibold text-white">Open workspace</Link> : <>
                <Link href="/login" onClick={close} className="flex-1 rounded-lg border border-[var(--color-rule)] px-4 py-3 text-center text-sm font-semibold">Sign in</Link>
                <Link href="/signup" onClick={close} className="flex-1 rounded-lg bg-[var(--color-accent)] px-4 py-3 text-center text-sm font-semibold text-white">Get started</Link>
              </>}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
