"use client";

import DashboardHeader from "@/components/dashboard/DashboardHeader";

interface HeaderProps {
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

export default function Header({ user, onMenuToggle }: HeaderProps) {
  return (
    <DashboardHeader
      role="creator"
      name={user?.creatorProfile?.displayName || user?.name || "Creator"}
      email={user?.email || ""}
      avatarUrl={user?.creatorProfile?.avatarUrl}
      profileHref="/dashboard/creator/profile"
      onMenuToggle={onMenuToggle ?? (() => undefined)}
    />
  );
}
