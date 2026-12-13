"use client";

import { useState } from "react";
import BrandHeader from "@/components/dashboard/BrandHeader";
import BrandSidebar from "@/components/dashboard/BrandSidebar";
import MobileSidebar from "@/components/dashboard/MobileSidebar";

interface BrandDashboardShellProps {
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
  };
  children: React.ReactNode;
}

export default function BrandDashboardShell({ user, children }: BrandDashboardShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  return (
    <div className="dashboard-root min-h-screen w-full flex bg-[var(--color-paper)]">
      <BrandSidebar user={user} />

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <BrandHeader user={user} onMenuToggle={() => setMobileSidebarOpen((p) => !p)} />
        <main className="dashboard-main min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto min-h-full w-full max-w-[1600px]">
            {children}
          </div>
        </main>
      </div>

      <MobileSidebar
        isOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
        user={user}
      />
    </div>
  );
}
