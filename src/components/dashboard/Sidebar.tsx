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
} from "lucide-react";

interface SidebarProps {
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
  Settings: Settings,
};

const navItems = [
  { label: "Dashboard", href: "/dashboard/creator", icon: "Dashboard" },
  { label: "Rankings", href: "/dashboard/creator/rankings", icon: "Rankings" },
  { label: "Discover Campaigns", href: "/dashboard/creator/discover-campaigns", icon: "Discover Campaigns" },
  { label: "My Applications", href: "/dashboard/creator/my-applications", icon: "My Applications" },
  { label: "Messages", href: "/dashboard/creator/messages", icon: "Messages", badge: 0 },
  { label: "Portfolio", href: "/dashboard/creator/portfolio", icon: "Portfolio" },
  { label: "Analytics", href: "/dashboard/creator/analytics", icon: "Analytics" },
  { label: "Profile", href: "#profile", icon: "Profile" },
  { label: "Settings", href: "/dashboard/creator/settings", icon: "Settings" },
];

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  const profile = user?.creatorProfile ?? null;
  const displayName = profile?.displayName || user?.name || "Creator";
  const avatar = profile?.avatarUrl;

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  const isActive = (href: string) => {
    if (href === "#profile") return pathname.startsWith("/dashboard/creator/profile");
    if (href === "/dashboard/creator") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside className="sticky top-0 hidden h-screen w-[264px] shrink-0 flex-col overflow-y-auto border-r border-[var(--color-rule)] bg-white/90 backdrop-blur-xl lg:flex" aria-label="Creator dashboard navigation">
      <div className="flex flex-col gap-5 px-4 py-6">
        <div className="mb-1 flex items-center gap-2">
          <Link
            href="/dashboard/creator"
            aria-label="Yinstatop Brand Dashboard"
            className="mb-1 flex h-12 w-full items-center justify-start rounded-xl px-2"
          >
            <Image
              src="/images/yinstatop-logo.png"
              alt="Yinstatop"
              width={220}
              height={64}
              unoptimized
              priority
              className="h-auto max-h-12 w-auto max-w-full object-contain mix-blend-multiply"
            />
          </Link>
        </div>

        <nav aria-label="Creator dashboard pages" className="flex flex-col gap-1">
          {navItems.map((item) => {
            const Icon = ICONS[item.label];
            const active = isActive(item.href);
            const badge = item.badge;
            const href = item.href === "#profile" ? "/dashboard/creator/profile" : item.href;

            return (
              <Link
                key={item.label}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200 ${
                  active
                    ? "bg-[var(--color-accent-soft)] text-[var(--color-accent-deep)] font-semibold ring-1 ring-inset ring-[var(--color-accent)]/10"
                    : "text-[var(--color-muted)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)]"
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${active ? "text-[var(--color-accent)]" : ""}`} aria-hidden="true" />
                <span className="min-w-0 flex-1">{item.label}</span>
                {badge != null && badge > 0 && (
                  <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-accent)] px-1.5 text-[10px] font-bold text-[var(--color-accent-ink)]">
                    {badge}
                  </span>
                )}
                <ChevronRight className={`h-3 w-3 shrink-0 transition-transform duration-200 ${
                  active ? "text-[var(--color-accent)]" : "text-[var(--color-muted)]"
                }`} />
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto border-t border-[var(--color-rule)] px-4 py-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="relative">
            {avatar ? (
              <SafeAvatar
                src={avatar}
                alt="Profile"
                width={36}
                height={36}
                className="h-9 w-9 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm shadow-sm"
              />
            ) : (
              <div className="h-9 w-9 rounded-full bg-[var(--color-accent)] flex items-center justify-center text-[var(--color-accent-ink)] font-semibold text-sm shadow-sm">
                {displayName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--color-ink)]">
              {(profile?.displayName ?? user?.name) || "Creator"}
            </p>
            {profile?.username && (
              <p className="text-xs text-[var(--color-muted)]">@{profile.username}</p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--color-error)] transition-colors hover:bg-[var(--color-error)]/10"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
