import Link from "next/link";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export const metadata = { title: "Instagram Data Deletion — Yinstatop" };
export default async function DataDeletionPage({ searchParams }: { searchParams: Promise<{ confirmation?: string | string[] }> }) {
  const { confirmation } = await searchParams;
  const code = typeof confirmation === "string" ? confirmation : undefined;
  const receipt = code && /^[a-f0-9]{40}$/.test(code)
    ? await prisma.socialDeletionReceipt.findUnique({ where: { confirmationCode: code }, select: { status: true, completedAt: true } })
    : null;
  return <main className="mx-auto max-w-2xl px-6 py-20"><h1 className="text-3xl font-bold">Instagram data deletion</h1><p className="mt-4 text-[var(--color-muted)]">A valid Meta data deletion request removes the linked Instagram account, synchronized media insights, Instagram metric snapshots, and derived rankings. You can also disconnect Instagram in Creator Settings.</p>{code && <section aria-live="polite" className="mt-6 rounded-2xl border border-purple-100 bg-white p-5"><h2 className="font-semibold">Request status</h2>{receipt ? <p className="mt-2 text-sm">Deletion {receipt.status.toLowerCase()}{receipt.completedAt ? ` on ${receipt.completedAt.toISOString()}` : ""}. Confirmation code: <code>{code}</code></p> : <p className="mt-2 text-sm">No completed request was found for this confirmation code. Check that the code was copied correctly.</p>}</section>}<Link href="/" className="mt-6 inline-flex text-sm font-semibold text-[var(--color-accent)]">Return to Yinstatop</Link></main>;
}
