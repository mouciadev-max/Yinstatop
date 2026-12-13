"use client";

import DashboardHeader from "@/components/dashboard/DashboardHeader";

interface BrandHeaderProps {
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
  onMenuToggle: () => void;
}

export default function BrandHeader({ user, onMenuToggle }: BrandHeaderProps) {
  const profile = user?.brandProfile;
  return (
    <DashboardHeader
      role="brand"
      name={profile?.companyName || user?.name || "Brand"}
      email={user?.email || ""}
      avatarUrl={profile?.avatarUrl}
      profileHref="/dashboard/brand/profile"
      onMenuToggle={onMenuToggle}
    />
  );
}
