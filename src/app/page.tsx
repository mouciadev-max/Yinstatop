export const dynamic = "force-dynamic";

import { getCurrentUser } from "@/lib/auth/session";
import Navbar from "@/components/navbar/Navbar";
import Hero from "@/components/home/Hero";
import AboutSection from "@/components/home/AboutSection";
import CreatorRankings from "@/components/home/CreatorRankings";
import ExploreSection from "@/components/home/ExploreSection";
import Footer from "@/components/home/Footer";
import { getPublicCampaignPreviews, getPublicCreatorPreviews } from "@/lib/public-homepage";

export default async function Home() {
  const [user, creators, campaigns] = await Promise.all([
    getCurrentUser(),
    getPublicCreatorPreviews().catch(() => null),
    getPublicCampaignPreviews().catch(() => null),
  ]);
  const campaignPreviews = campaigns?.map(({ id, title, brandName, category }) => ({ id, title, brandName, category })) ?? null;

  return (
    <>
      <Navbar user={user ? { role: user.role } : null} />

      <main>
        <Hero />
        <CreatorRankings creators={creators ?? []} loadFailed={creators === null} />
        <ExploreSection campaigns={campaignPreviews} />
        <AboutSection />
      </main>
      <Footer />
    </>
  );
}
