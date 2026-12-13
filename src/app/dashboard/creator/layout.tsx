import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import DashboardShell from "@/components/dashboard/DashboardShell";

import "../brand/base.css";

export const metadata = {
  title: "Creator Dashboard — Yinstatop",
};

export const dynamic = "force-dynamic";

export default async function CreatorDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "CREATOR") {
    redirect("/dashboard/brand");
  }

  return (
    <DashboardShell user={user}>
      {children}
    </DashboardShell>
  );
}
