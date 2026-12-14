export const dynamic = "force-dynamic";

import { getCurrentUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import Navbar from "@/components/navbar/Navbar";
import Hero from "@/components/home/Hero";
import AboutSection from "@/components/home/AboutSection";
import CreatorRankings from "@/components/home/CreatorRankings";
import ExploreSection from "@/components/home/ExploreSection";
import Footer from "@/components/home/Footer";
import { getPublicCreatorPreviews } from "@/lib/public-homepage";

export default async function Home() {
  const user = await getCurrentUser();

  if (user) {
    const dashboard = user.role === "BRAND" ? "/dashboard/brand" : "/dashboard/creator";
    redirect(dashboard);
  }

  let creators: Awaited<ReturnType<typeof getPublicCreatorPreviews>> = [];
  let creatorPreviewsUnavailable = false;
  try {
    creators = await getPublicCreatorPreviews();
  } catch {
    creatorPreviewsUnavailable = true;
  }

  return (
    <>
      <Navbar user={user} />

      <main>
        <Hero />
        <CreatorRankings creators={creators} loadFailed={creatorPreviewsUnavailable} />
        <ExploreSection />
        <AboutSection />
      </main>
      <Footer />
    </>
  );
}
