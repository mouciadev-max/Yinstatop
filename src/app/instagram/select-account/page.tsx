"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SafeAvatar from "@/components/shared/SafeAvatar";

type InstagramAccountOption = { instagramAccountId: string; username: string; accountType: string | null; profilePictureUrl: string | null };

export default function SelectInstagramAccountPage() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<InstagramAccountOption[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/auth/instagram/accounts", { cache: "no-store" })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.error ?? "Could not load authorized Instagram accounts.");
        setAccounts(body.accounts);
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : "Could not load authorized Instagram accounts."))
      .finally(() => setLoading(false));
  }, []);

  async function choose(instagramAccountId: string) {
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/auth/instagram/select-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instagramAccountId }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not connect this Instagram account.");
      if (typeof body.redirectUrl !== "string" || !body.redirectUrl.startsWith("/dashboard/creator/settings?instagram=")) throw new Error("The account was linked, but Yinstatop could not finish the redirect. Open Creator Settings to check the connection.");
      router.replace(body.redirectUrl);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not connect this Instagram account.");
      setSubmitting(false);
    }
  }

  return <main className="flex min-h-screen items-center justify-center bg-[#F7F4FC] px-4 py-10 text-[#171326]">
    <section className="w-full max-w-lg rounded-3xl border border-purple-100 bg-white p-7 shadow-xl shadow-purple-500/5 sm:p-9">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7545ED]">Instagram connection</p>
      <h1 className="mt-3 text-2xl font-semibold">Choose your Creator account</h1>
      <p className="mt-2 text-sm leading-6 text-[#625B73]">Select the professional Instagram account you want to connect to Yinstatop.</p>
      {loading && <p className="mt-6 text-sm text-[#625B73]">Loading the accounts you authorized…</p>}
      {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {submitting && <p role="status" className="mt-4 rounded-xl bg-purple-50 p-3 text-sm leading-6 text-[#625B73]">Account linking is completing. Yinstatop is retrieving your authorized profile, posts and available analytics. If Meta returns an error, the linked account is preserved and you can retry from Settings.</p>}
      <div className="mt-6 space-y-3">
        {accounts.map((account) => <button key={account.instagramAccountId} disabled={submitting} onClick={() => choose(account.instagramAccountId)} className="flex w-full items-center gap-4 rounded-2xl border border-purple-100 p-4 text-left transition hover:border-[#7545ED] hover:bg-purple-50 disabled:opacity-60">
          <SafeAvatar src={account.profilePictureUrl} alt={`${account.username} Instagram profile`} width={48} height={48} className="h-12 w-12 rounded-full object-cover" />
          <span className="min-w-0 flex-1"><span className="block truncate font-semibold">@{account.username}</span><span className="mt-1 block text-xs text-[#898397]">{account.accountType ?? "Instagram professional account"}</span></span>
          <span className="text-sm font-semibold text-[#7545ED]">{submitting ? "Connecting…" : "Select"}</span>
        </button>)}
      </div>
    </section>
  </main>;
}
