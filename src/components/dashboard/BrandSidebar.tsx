"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import Image from "next/image";
import SafeAvatar from "@/components/shared/SafeAvatar";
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
  ChevronRight,
  Users,
  CreditCard,
  Bell,
} from "lucide-react";

interface BrandSidebarProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    brandProfile?: {
      id: string;
      companyName: string | null;
      avatarUrl: string | null;
      website: string | null;
      industry: string | null;
    } | null;
  } | null;
}

const ICONS: Record<string, React.ElementType> = {
  Overview: LayoutDashboard,
  "Creator Rankings": BarChart2,
  "Discover Creators": Users,
  Campaigns: Briefcase,
  Applications: FileText,
  Collaborations: ImageIcon,
  Messages: MessageCircle,
  "Saved Creators": Users,
  "Analytics & Reports": Activity,
  Notifications: Bell,
  "Billing & Payments": CreditCard,
  "Brand Profile": User,
  Settings,
};

const mainNavItems = [
  { label: "Overview", href: "/dashboard/brand", icon: "Overview" },
  { label: "Creator Rankings", href: "/dashboard/brand/rankings", icon: "Creator Rankings" },
  { label: "Discover Creators", href: "/dashboard/brand/discover-creators", icon: "Discover Creators" },
  { label: "Campaigns", href: "/dashboard/brand/campaigns", icon: "Campaigns" },
  { label: "Applications", href: "/dashboard/brand/applications", icon: "Applications" },
  { label: "Collaborations", href: "/dashboard/brand/collaborations", icon: "Collaborations" },
  { label: "Messages", href: "/dashboard/brand/messages", icon: "Messages", badge: 0 },
  { label: "Saved Creators", href: "/dashboard/brand/saved-creators", icon: "Saved Creators" },
];

const managementNavItems = [
  { label: "Analytics & Reports", href: "/dashboard/brand/analytics", icon: "Analytics & Reports" },
  { label: "Notifications", href: "/dashboard/brand/notifications", icon: "Notifications", badge: 0 },
  { label: "Billing & Payments", href: "/dashboard/brand/billing", icon: "Billing & Payments" },
  { label: "Brand Profile", href: "/dashboard/brand/profile", icon: "Brand Profile" },
  { label: "Settings", href: "/dashboard/brand/settings", icon: "Settings" },
];

export default function BrandSidebar({ user }: BrandSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  const profile = user?.brandProfile ?? null;
  const companyName = profile?.companyName || user?.name || "Brand";
  const avatar = profile?.avatarUrl;

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const isActive = (href: string) => {
    if (href === "/dashboard/brand") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside
      className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col overflow-y-auto border-r border-[var(--color-rule)] bg-white/90 backdrop-blur-xl lg:flex"
      aria-label="Brand dashboard navigation"
    >
      <div className="flex flex-col gap-5 px-4 py-6">
        <div className="mb-1 flex items-center gap-2">
          <Link
            href="/dashboard/brand"
            aria-label="Yinstatop Brand Dashboard"
            className="mb-1 flex h-12 w-full items-center justify-start rounded-xl px-2"
          >
            <Image
              src="/images/yinstatop-logo-transparent.png"
              alt="Yinstatop"
              width={220}
              height={64}
              unoptimized
              priority
              className="h-auto max-h-12 w-auto max-w-full object-contain object-center"
            />
          </Link>
        </div>

        <nav aria-label="Brand dashboard pages" className="flex flex-col gap-1">
          <h6 className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
            Main Menu
          </h6>
          {mainNavItems.map((item) => {
            const Icon = ICONS[item.label];
            const active = isActive(item.href);
            const badge = item.badge;

            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200 ${
                  active
                    ? "bg-[var(--color-accent-soft)] font-semibold text-[var(--color-accent-deep)] ring-1 ring-inset ring-[var(--color-accent)]/10"
                    : "text-[var(--color-muted)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-105 ${active ? "text-[var(--color-accent)]" : ""}`} aria-hidden="true" />
                <span className="min-w-0 flex-1">{item.label}</span>
                {badge && badge > 0 && (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-accent)] px-1.5 text-[10px] font-bold text-[var(--color-accent-ink)]">
                    {badge}
                  </span>
                )}
                <ChevronRight className={`ml-auto w-3 h-3 shrink-0 transition-transform duration-200 ${
                  active ? "text-[var(--color-accent)]" : "text-[var(--color-muted)]"
                }`} />
              </Link>
            );
          })}

          <h6 className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)] mt-4">
            Management
          </h6>
          {managementNavItems.map((item) => {
            const Icon = ICONS[item.label];
            const active = isActive(item.href);
            const badge = item.badge;

            return (
              <Link
                key={item.label}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200 ${
                  active
                    ? "bg-[var(--color-accent-soft)] font-semibold text-[var(--color-accent-deep)] ring-1 ring-inset ring-[var(--color-accent)]/10"
                    : "text-[var(--color-muted)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 transition-transform duration-200 group-hover:scale-105 ${active ? "text-[var(--color-accent)]" : ""}`} aria-hidden="true" />
                <span className="min-w-0 flex-1">{item.label}</span>
                {badge && badge > 0 && (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-accent)] px-1.5 text-[10px] font-bold text-[var(--color-accent-ink)]">
                    {badge}
                  </span>
                )}
                <ChevronRight className={`ml-auto w-3 h-3 shrink-0 transition-transform duration-200 ${
                  active ? "text-[var(--color-accent)]" : "text-[var(--color-muted)]"
                }`} />
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto border-t border-[var(--color-rule)] px-4 py-5">
        <button
          type="button"
          onClick={handleLogout}
          className="mb-4 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--color-error)] transition-colors hover:bg-[var(--color-error)]/10"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>

        <div className="flex items-center gap-3 border-t border-[var(--color-rule)] pt-4">
          <div className="relative">
            {avatar ? (
              <SafeAvatar
                src={avatar}
                alt="Brand"
                width={36}
                height={36}
                className="h-9 w-9 rounded-full object-cover border border-[var(--color-rule-2)] shadow-sm"
                priority
              />
            ) : (
              <div className="h-9 w-9 rounded-full bg-[var(--color-accent)] flex items-center justify-center text-[var(--color-accent-ink)] font-semibold text-sm shadow-sm">
                {companyName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[var(--color-ink)]">
              {companyName}
            </p>
            {user?.email && (
              <p className="truncate text-xs text-[var(--color-muted)]">{user.email}</p>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
