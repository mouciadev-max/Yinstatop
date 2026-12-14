import type { Metadata } from "next";
import CreatorInstagramOnboarding from "@/components/dashboard/CreatorInstagramOnboarding";

export const metadata: Metadata = { title: "Optional Instagram setup — Creator Dashboard — Yinstatop" };

export default async function CreatorOnboardingPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  return <CreatorInstagramOnboarding nextPath={typeof next === "string" ? next : null} />;
}
