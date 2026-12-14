import Link from "next/link";

export const metadata = { title: "Verify your email — Yinstatop", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
// Verification tokens are URL credentials; never prerender or cache this page.
export const dynamic = "force-dynamic";
export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  const valid = typeof token === "string" && /^[a-f0-9]{64}$/.test(token);
  return <main className="flex min-h-screen items-center justify-center bg-[#FCFAFF] px-5 py-10"><section className="w-full max-w-md rounded-3xl border border-purple-100 bg-white p-8 text-center shadow-xl shadow-purple-500/5"><h1 className="text-2xl font-extrabold text-[#171326]">Verify your email</h1>{valid ? <><p className="mt-3 text-sm text-[#777187]">Confirm that you own this email address to finish setting up your Yinstatop account. You can connect Instagram analytics separately from Creator Settings.</p><form action="/api/auth/verify-email" method="post" className="mt-6"><input type="hidden" name="token" value={token} /><button type="submit" className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#7545ED] px-4 text-sm font-semibold text-white hover:bg-[#6535DD]">Verify email and continue</button></form></> : <p className="mt-3 text-sm text-[#777187]">This verification link is invalid or incomplete. Start again from Yinstatop signup.</p>}<Link href="/signup" className="mt-6 inline-flex text-sm font-semibold text-[#7545ED]">Return to signup</Link></section></main>;
}
