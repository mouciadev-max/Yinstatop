import type { Metadata } from "next";
import CreatorInstagramOnboarding from "@/components/dashboard/CreatorInstagramOnboarding";

export const metadata: Metadata = { title: "Optional Instagram setup — Creator Dashboard — Yinstatop" };

export default function CreatorOnboardingPage({ searchParams }: { searchParams?: { next?: string } }) {
  return <CreatorInstagramOnboarding nextPath={searchParams?.next ?? null} />;
}
