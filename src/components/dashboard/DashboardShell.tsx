"use client";

import { useState } from "react";
import Header from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";
import MobileSidebar from "@/components/dashboard/MobileSidebar";

interface DashboardShellProps {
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
  };
  children: React.ReactNode;
}

export default function DashboardShell({ user, children }: DashboardShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  return (
    <div className="dashboard-root min-h-screen w-full flex bg-[var(--color-paper)]">
      {/* Left sidebar — full viewport height, ~256px wide */}
      <Sidebar user={user} />

      {/* Right section: header stacked above main content */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <Header user={user} onMenuToggle={() => setMobileSidebarOpen((p) => !p)} />
        <main className="dashboard-main min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto min-h-full w-full max-w-[1600px]">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile sidebar drawer (overlay) */}
      <MobileSidebar
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
        user={user}
      />
    </div>
  );
}
