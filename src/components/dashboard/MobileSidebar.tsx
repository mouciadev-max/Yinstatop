"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import SafeAvatar from "@/components/shared/SafeAvatar";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard,
  BarChart2,
  Briefcase,
  FileText,
  MessageCircle,
  Image as ImageIcon,
  Activity,
  User,
  Settings,
  LogOut,
  X,
  Users,
  CreditCard,
  Bell,
  Handshake,
} from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { MOTION } from "@/lib/motion";

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  user: {
    name: string;
    role?: string;
    creatorProfile?: {
      username: string | null;
      avatarUrl: string | null;
      displayName: string | null;
    } | null;
    brandProfile?: {
      companyName: string | null;
      avatarUrl: string | null;
      website: string | null;
      industry: string | null;
    } | null;
  } | null;
}

const ICONS: Record<string, React.ElementType> = {
  Dashboard: LayoutDashboard,
  Rankings: BarChart2,
  "Discover Campaigns": Briefcase,
  "My Applications": FileText,
  Messages: MessageCircle,
  Portfolio: ImageIcon,
  Analytics: Activity,
  Profile: User,
  Settings,
};

const navItems = [
  { label: "Dashboard", href: "/dashboard/creator", icon: "Dashboard" },
  { label: "Rankings", href: "/dashboard/creator/rankings", icon: "Rankings" },
  { label: "Discover Campaigns", href: "/dashboard/creator/discover-campaigns", icon: "Discover Campaigns" },
  { label: "My Applications", href: "/dashboard/creator/my-applications", icon: "My Applications" },
  { label: "Messages", href: "/dashboard/creator/messages", icon: "Messages" },
  { label: "Portfolio", href: "/dashboard/creator/portfolio", icon: "Portfolio" },
  { label: "Analytics", href: "/dashboard/creator/analytics", icon: "Analytics" },
  { label: "Profile", href: "#profile", icon: "Profile" },
  { label: "Settings", href: "/dashboard/creator/settings", icon: "Settings" },
];

const brandNavItems = [
  { label: "Overview", href: "/dashboard/brand", icon: LayoutDashboard },
  { label: "Creator Rankings", href: "/dashboard/brand/rankings", icon: BarChart2 },
  { label: "Discover Creators", href: "/dashboard/brand/discover-creators", icon: Users },
  { label: "Campaigns", href: "/dashboard/brand/campaigns", icon: Briefcase },
  { label: "Applications", href: "/dashboard/brand/applications", icon: FileText },
  { label: "Collaborations", href: "/dashboard/brand/collaborations", icon: Handshake },
  { label: "Messages", href: "/dashboard/brand/messages", icon: MessageCircle },
  { label: "Saved Creators", href: "/dashboard/brand/saved-creators", icon: Users },
  { label: "Analytics", href: "/dashboard/brand/analytics", icon: Activity },
  { label: "Notifications", href: "/dashboard/brand/notifications", icon: Bell },
  { label: "Billing", href: "/dashboard/brand/billing", icon: CreditCard },
  { label: "Profile", href: "/dashboard/brand/profile", icon: User },
  { label: "Settings", href: "/dashboard/brand/settings", icon: Settings },
];

export default function MobileSidebar({ isOpen, onClose, user }: MobileSidebarProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const { logout } = useAuth();
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const profile = user?.creatorProfile ?? null;
  const isBrand = user?.role === "BRAND";
  const displayName = isBrand
    ? user?.brandProfile?.companyName || user?.name || "Brand"
    : profile?.displayName || user?.name || "Creator";
  const avatar = isBrand ? user?.brandProfile?.avatarUrl : profile?.avatarUrl;
  const items = isBrand
    ? brandNavItems
    : navItems.map((item) => ({
        label: item.label,
        href:
          item.label === "Profile"
            ? "/dashboard/creator/profile"
            : item.href,
        icon: ICONS[item.icon],
      }));

  const handleLogout = async () => {
    await logout();
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduceMotion ? { duration: 0 } : { duration: MOTION.duration.interaction }}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm lg:hidden"
            onClick={onClose}
          />
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label={`${isBrand ? "Brand" : "Creator"} dashboard navigation`}
            initial={false}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            className="fixed inset-y-0 left-0 z-50 flex w-[min(20rem,calc(100vw-2rem))] flex-col border-r border-[var(--color-rule)] bg-[var(--color-paper)] shadow-2xl lg:hidden"
            transition={reduceMotion ? { duration: 0 } : { type: "spring", damping: 25, stiffness: 300 }}
          >
            <div className="flex items-center justify-between border-b border-[var(--color-rule)] px-5 py-4">
              <Link href={isBrand ? "/dashboard/brand" : "/dashboard/creator"} onClick={onClose} className="text-sm font-bold tracking-tight text-[var(--color-ink)]">
                <span className="text-[var(--color-accent)]">Y</span>instatop
              </Link>
              <button ref={closeButtonRef} type="button" onClick={onClose} aria-label="Close navigation" className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--color-ink-2)] transition-colors hover:bg-[var(--color-paper-2)]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <nav aria-label="Dashboard pages" className="flex flex-col gap-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  const active = item.href === "/dashboard/creator" || item.href === "/dashboard/brand"
                    ? pathname === item.href
                    : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition-colors ${active ? "bg-[var(--color-accent-soft)] font-semibold text-[var(--color-ink)] shadow-[inset_2px_0_0_var(--color-accent)]" : "font-medium text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-accent)]"}`}
                    >
                      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-[var(--color-rule)] p-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-[var(--color-error)] transition hover:bg-[var(--color-error)]/10"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>

            <div className="border-t border-[var(--color-rule)] p-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  {avatar ? (
                    <SafeAvatar
                      src={avatar}
                      alt="Profile"
                      width={36}
                      height={36}
                      className="h-9 w-9 rounded-full border border-[var(--color-rule)] object-cover shadow-sm"
                      priority
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--color-accent)] text-sm font-semibold text-[var(--color-accent-ink)] shadow-sm">
                      {displayName.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#171323]">
                    {displayName}
                  </p>
                  {profile?.username && (
                    <p className="truncate text-xs text-[#777187]">
                      @{profile.username}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
