import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Navbar from "@/components/navbar/Navbar";
import PublicCreatorCard from "@/components/home/PublicCreatorCard";
import { getCurrentUser } from "@/lib/auth/session";
import { getPublicCreatorPreview } from "@/lib/public-homepage";
import { homepageLink } from "@/lib/public-homepage-rules";

export default async function CreatorPreviewPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(homepageLink(`/creator-preview/${encodeURIComponent(username)}`, null));

  const creator = await getPublicCreatorPreview(username);
  if (!creator) notFound();

  return (
    <>
      <Navbar user={{ role: user.role }} />
      <main className="mx-auto max-w-lg px-5 py-16">
        <Link href="/#rankings" className="text-sm font-semibold text-[var(--color-accent)] hover:underline">Back to public rankings</Link>
        <h1 className="mb-5 mt-4 text-3xl font-semibold text-[var(--color-ink)]">Creator profile</h1>
        <PublicCreatorCard creator={creator} />
      </main>
    </>
  );
}
