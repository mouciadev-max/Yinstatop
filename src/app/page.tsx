export const dynamic = "force-dynamic";

import { getCurrentUser } from "@/lib/auth/session";
import { redirect } from "next/navigation";
import Navbar from "@/components/navbar/Navbar";
import Hero from "@/components/home/Hero";
import AboutSection from "@/components/home/AboutSection";

export default async function Home() {
  const user = await getCurrentUser();

  if (user) {
    const dashboard = user.role === "BRAND" ? "/dashboard/brand" : "/dashboard/creator";
    redirect(dashboard);
  }

  return (
    <>
      <Navbar user={user} />

      <main>
        <Hero />
        <AboutSection />
      </main>
    </>
  );
}
