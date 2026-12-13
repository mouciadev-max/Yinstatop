import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import BrandDashboardShell from "@/components/dashboard/BrandDashboardShell";

import "./base.css";

export const metadata = {
  title: "Brand Dashboard — Yinstatop",
};

export const dynamic = "force-dynamic";

export default async function BrandDashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "BRAND") {
    redirect("/dashboard/creator");
  }

  return (
    <BrandDashboardShell user={user}>
      {children}
    </BrandDashboardShell>
  );
}
