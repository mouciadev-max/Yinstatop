"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowUpRight, Save, UserRound } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import FormField from "@/components/shared/FormField";
import Button from "@/components/shared/Button";
import Toast from "@/components/shared/Toast";
import LoadingSkeleton from "@/components/shared/LoadingSkeleton";
import CreatorVerificationPanel from "@/components/dashboard/CreatorVerificationPanel";

type CreatorProfile = {
  id: string;
  displayName: string | null;
  bio: string | null;
  niche: string | null;
  location: string | null;
  avatarUrl: string | null;
  portfolioUrl: string | null;
  instagramUrl: string | null;
  youtubeUrl: string | null;
  tiktokUrl: string | null;
};

type ProfileForm = { [Key in Exclude<keyof CreatorProfile, "id">]: string };
type InstagramOverview = {
  account: { username: string; status: string; lastSuccessfulSyncAt: string | null } | null;
  metrics: { followers: number | null; following: number | null; mediaCount: number | null; reach: number | null; views: number | null; likes: number | null; comments: number | null } | null;
};

const EMPTY_FORM: ProfileForm = {
  displayName: "",
  bio: "",
  niche: "",
  location: "",
  avatarUrl: "",
  portfolioUrl: "",
  instagramUrl: "",
  youtubeUrl: "",
  tiktokUrl: "",
};

export default function CreatorProfileSettingsPage() {
  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [instagram, setInstagram] = useState<InstagramOverview>({ account: null, metrics: null });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/creators/me", { cache: "no-store" });
      if (!response.ok) throw new Error(response.status === 404 ? "Your creator profile has not been created yet." : "Unable to load your profile.");
      const data = await response.json();
      const profile = data.profile as CreatorProfile;
      setProfileId(profile.id);
      setForm({
        displayName: profile.displayName ?? "",
        bio: profile.bio ?? "",
        niche: profile.niche ?? "",
        location: profile.location ?? "",
        avatarUrl: profile.avatarUrl ?? "",
        portfolioUrl: profile.portfolioUrl ?? "",
        instagramUrl: profile.instagramUrl ?? "",
        youtubeUrl: profile.youtubeUrl ?? "",
        tiktokUrl: profile.tiktokUrl ?? "",
      });
      const [statusResult, insightsResult] = await Promise.allSettled([
        fetch("/api/instagram/status", { cache: "no-store" }).then((result) => result.ok ? result.json() : null),
        fetch("/api/instagram/insights?days=90", { cache: "no-store" }).then((result) => result.ok ? result.json() : null),
      ]);
      const status = statusResult.status === "fulfilled" ? statusResult.value : null;
      const insights = insightsResult.status === "fulfilled" ? insightsResult.value : null;
      setInstagram({
        account: status?.account ? {
          username: status.account.username,
          status: status.account.status,
          lastSuccessfulSyncAt: status.account.lastSuccessfulSyncAt ?? null,
        } : null,
        metrics: insights?.snapshots?.at(-1) ? {
          followers: insights.snapshots.at(-1).followers ?? null,
          following: insights.snapshots.at(-1).following ?? null,
          mediaCount: insights.snapshots.at(-1).mediaCount ?? null,
          reach: insights.snapshots.at(-1).reach ?? null,
          views: insights.snapshots.at(-1).views ?? null,
          likes: insights.snapshots.at(-1).likes ?? null,
          comments: insights.snapshots.at(-1).comments ?? null,
        } : null,
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load your profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // A route-mounted fetch needs to initialize loading/error state before its request.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadProfile();
  }, [loadProfile]);

  const update = (field: keyof ProfileForm, value: string) => {
    setSaved(false);
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/creators/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save your profile.");
      setSaved(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="px-4 py-6 sm:px-6 lg:px-8"><PageHeader title="Public profile" subtitle="Manage how brands see your creator profile." /><LoadingSkeleton variant="card" count={2} /></div>;
  }

  return (
    <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Creator workspace"
        title="Public profile"
        subtitle="Keep your profile details current so brands can assess fit and reach you."
        action={profileId ? <Link href={`/dashboard/creator/profile/${encodeURIComponent(profileId)}`} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 text-sm font-semibold text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]">Preview public profile<ArrowUpRight className="h-4 w-4" aria-hidden="true" /></Link> : undefined}
      />

      {error && <Toast variant="error">{error} <button type="button" className="ml-2 font-semibold underline" onClick={() => void loadProfile()}>Try again</button></Toast>}
      {saved && <Toast variant="success">Your profile changes have been saved.</Toast>}

      <CreatorVerificationPanel />

      <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 shadow-sm sm:p-6" aria-label="Connected Instagram account metrics">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold text-[var(--color-ink)]">Connected Instagram</h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              {instagram.account?.status === "CONNECTED" ? `@${instagram.account.username} · Connected` : instagram.account?.status === "REAUTH_REQUIRED" ? "Reconnect required" : "No connected Instagram account"}
            </p>
            {instagram.account?.lastSuccessfulSyncAt && <p className="mt-1 text-xs text-[var(--color-muted)]">Last successful sync {new Date(instagram.account.lastSuccessfulSyncAt).toLocaleString()}</p>}
          </div>
          <Link href="/dashboard/creator/settings" className="inline-flex h-9 items-center rounded-xl border border-[var(--color-rule)] px-3 text-sm font-semibold text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]">Manage connection</Link>
        </div>
        {instagram.metrics ? (
          <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {([ ["Followers", instagram.metrics.followers], ["Following", instagram.metrics.following], ["Media", instagram.metrics.mediaCount], ["Reach", instagram.metrics.reach], ["Views", instagram.metrics.views], ["Likes", instagram.metrics.likes], ["Comments", instagram.metrics.comments] ] as Array<[string, number | null]>).map(([label, value]) => (
              <div key={label} className="rounded-xl bg-[var(--color-paper-2)] p-3"><dt className="text-xs text-[var(--color-muted)]">{label}</dt><dd className="mt-1 font-semibold text-[var(--color-ink)]">{value === null ? "Unavailable" : value.toLocaleString()}</dd></div>
            ))}
          </dl>
        ) : <p className="mt-3 text-sm text-[var(--color-muted)]">Authorized Instagram metrics will appear after the first successful synchronization.</p>}
      </section>

      {!error && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)]"><UserRound className="h-5 w-5" aria-hidden="true" /></span>
              <div><h2 className="font-semibold text-[var(--color-ink)]">Profile details</h2><p className="text-xs text-[var(--color-muted)]">A clear introduction helps brands find the right partnership fit.</p></div>
            </div>
            <div className="grid gap-x-5 sm:grid-cols-2">
              <FormField label="Display name" htmlFor="creator-display-name" required>
                <input id="creator-display-name" value={form.displayName} onChange={(event) => update("displayName", event.target.value)} maxLength={80} required className="h-11 w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)] outline-none transition-colors focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/15" />
              </FormField>
              <FormField label="Niche" htmlFor="creator-niche" helper="For example, beauty, food, fitness, or travel.">
                <input id="creator-niche" value={form.niche} onChange={(event) => update("niche", event.target.value)} maxLength={80} className="h-11 w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/15" />
              </FormField>
              <FormField label="Location" htmlFor="creator-location">
                <input id="creator-location" value={form.location} onChange={(event) => update("location", event.target.value)} maxLength={100} className="h-11 w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/15" />
              </FormField>
              <FormField label="Avatar URL" htmlFor="creator-avatar-url" helper="Use a publicly accessible image URL.">
                <input id="creator-avatar-url" type="url" value={form.avatarUrl} onChange={(event) => update("avatarUrl", event.target.value)} className="h-11 w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/15" />
              </FormField>
              <FormField label="Portfolio URL" htmlFor="creator-portfolio-url" helper="Link a portfolio site or work sample collection.">
                <input id="creator-portfolio-url" type="url" value={form.portfolioUrl} onChange={(event) => update("portfolioUrl", event.target.value)} className="h-11 w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/15" />
              </FormField>
              <div className="sm:col-span-2">
                <FormField label="About you" htmlFor="creator-bio" helper="Keep it concise and share what you create and who you reach.">
                  <textarea id="creator-bio" value={form.bio} onChange={(event) => update("bio", event.target.value)} maxLength={1200} rows={5} className="w-full resize-y rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-2.5 text-sm leading-6 text-[var(--color-ink)] outline-none focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/15" />
                </FormField>
              </div>
            </div>
          </section>

          <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 shadow-sm sm:p-6">
            <div className="mb-5"><h2 className="font-semibold text-[var(--color-ink)]">Social profiles</h2><p className="mt-1 text-xs text-[var(--color-muted)]">Link the channels brands can use to review your work.</p></div>
            <div className="grid gap-x-5 sm:grid-cols-2">
                <FormField label="Instagram profile URL (manual)" htmlFor="creator-instagram" helper="This link is self-submitted and remains unverified until you connect Instagram. It does not provide analytics."><input id="creator-instagram" type="url" inputMode="url" placeholder="https://www.instagram.com/yourhandle/" value={form.instagramUrl} onChange={(event) => update("instagramUrl", event.target.value)} className="h-11 w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/15" /></FormField>
              <FormField label="YouTube URL" htmlFor="creator-youtube"><input id="creator-youtube" type="url" value={form.youtubeUrl} onChange={(event) => update("youtubeUrl", event.target.value)} className="h-11 w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/15" /></FormField>
              <FormField label="TikTok URL" htmlFor="creator-tiktok"><input id="creator-tiktok" type="url" value={form.tiktokUrl} onChange={(event) => update("tiktokUrl", event.target.value)} className="h-11 w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-focus)] focus:ring-2 focus:ring-[var(--color-focus)]/15" /></FormField>
            </div>
          </section>

          <div className="flex justify-end">
            <Button type="submit" isLoading={saving}><Save className="h-4 w-4" aria-hidden="true" />Save profile</Button>
          </div>
        </form>
      )}
    </div>
  );
}
