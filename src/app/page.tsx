export const dynamic = "force-dynamic";

import { Suspense } from "react";
import type { Role } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth/session";
import Navbar from "@/components/navbar/Navbar";
import Hero from "@/components/home/Hero";
import AboutSection from "@/components/home/AboutSection";
import CreatorRankings from "@/components/home/CreatorRankings";
import PublicCampaigns from "@/components/home/PublicCampaigns";
import ExploreSection from "@/components/home/ExploreSection";
import Footer from "@/components/home/Footer";
import { getPublicCampaignPreviews, getPublicCreatorPreviews, type PublicCampaignPreview, type PublicCreatorPreview } from "@/lib/public-homepage";

async function RankingsPreview({ data, role }: { data: Promise<PublicCreatorPreview[] | null>; role: Role | null }) {
  return <CreatorRankings creators={await data} role={role} />;
}

async function CampaignsPreview({ data, role }: { data: Promise<PublicCampaignPreview[] | null>; role: Role | null }) {
  return <PublicCampaigns campaigns={await data} role={role} />;
}

function PreviewLoading({ id, title }: { id: string; title: string }) {
  return (
    <section id={id} aria-busy="true" className="scroll-mt-24 px-5 py-16 sm:px-8 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-3xl font-semibold">{title}</h2>
        <p role="status" className="mt-3 text-sm text-[var(--color-muted)]">Loading {title.toLowerCase()}…</p>
      </div>
    </section>
  );
}

export default async function Home() {
  const creators = getPublicCreatorPreviews().catch(() => null);
  const campaigns = getPublicCampaignPreviews().catch(() => null);
  const user = await getCurrentUser();
  const role = user?.role ?? null;

  return (
    <>
      <Navbar user={user ? { role: user.role } : null} />

      <main>
        <Hero />
        <Suspense fallback={<PreviewLoading id="rankings" title="Creator rankings" />}>
          <RankingsPreview data={creators} role={role} />
        </Suspense>
        <Suspense fallback={<PreviewLoading id="campaigns" title="Brand campaigns" />}>
          <CampaignsPreview data={campaigns} role={role} />
        </Suspense>
        <ExploreSection />
        <AboutSection />
      </main>
      <Footer />
    </>
  );
}
