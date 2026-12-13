"use client";

import { useState, type FormEvent } from "react";

type Props = { initialUsername?: string | null; initialFollowers?: number | null; onSaved?: () => void };

export default function ManualInstagramProfileForm({ initialUsername = "", initialFollowers = null, onSaved }: Props) {
  const [username, setUsername] = useState(initialUsername ?? "");
  const [followers, setFollowers] = useState(initialFollowers === null ? "" : String(initialFollowers));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setSaved(false);
    try {
      const response = await fetch("/api/creators/me/instagram-manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, followers: followers === "" ? null : Number(followers) }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Could not save the Instagram profile.");
      setUsername(body.manualProfile.username);
      setSaved(true);
      setMessage("Manual Instagram profile saved.");
      onSaved?.();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save the Instagram profile.");
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="space-y-4 rounded-2xl border border-[var(--color-rule)] bg-[var(--color-paper)] p-5">
    <div>
      <h3 className="font-semibold text-[var(--color-ink)]">Add Instagram manually</h3>
      <p className="mt-1 text-xs leading-5 text-[var(--color-muted)]">This adds a public profile link and an optional follower count. It does not verify ownership or import analytics.</p>
    </div>
    <label className="block text-sm font-medium text-[var(--color-ink-2)]" htmlFor="manual-instagram-handle">Instagram handle
      <span className="mt-1.5 flex h-11 items-center rounded-xl border border-[var(--color-rule)] bg-white px-3 focus-within:border-[var(--color-focus)]"><span className="mr-1 text-[var(--color-muted)]">@</span><input id="manual-instagram-handle" autoComplete="off" required maxLength={30} value={username} onChange={(event) => setUsername(event.target.value.replace(/^@/, ""))} className="min-w-0 flex-1 bg-transparent text-sm outline-none" placeholder="yourhandle" /></span>
    </label>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-medium text-[var(--color-ink-2)]" htmlFor="manual-instagram-followers">Follower count <span className="font-normal text-[var(--color-muted)]">(optional)</span>
        <input id="manual-instagram-followers" type="number" min="0" max="2147483647" step="1" inputMode="numeric" value={followers} onChange={(event) => setFollowers(event.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-[var(--color-rule)] bg-white px-3 text-sm outline-none focus:border-[var(--color-focus)]" placeholder="e.g. 2500" />
      </label>
      <div className="text-sm text-[var(--color-ink-2)]">Profile URL
        <output className="mt-1.5 flex h-11 items-center truncate rounded-xl bg-[var(--color-paper-2)] px-3 text-xs text-[var(--color-muted)]">{username.trim() ? `https://www.instagram.com/${username.trim().replace(/^@/, "")}/` : "Added automatically from your handle"}</output>
      </div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">Self-reported — not verified by Instagram</span>
      <button type="submit" disabled={busy || !username.trim()} className="inline-flex h-10 items-center justify-center rounded-xl bg-[#7545ED] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Saving…" : saved ? "Saved" : "Save profile"}</button>
    </div>
    {message && <p role={saved ? "status" : "alert"} className="text-sm text-[var(--color-muted)]">{message}</p>}
  </form>;
}
