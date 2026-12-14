"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import SafeAvatar from "@/components/shared/SafeAvatar";
import { useParams } from "next/navigation";
import { Users, ArrowRight } from "lucide-react";

interface CreatorProfile {
  username: string | null;
  instagramUsername: string | null;
  displayName: string | null;
  name: string;
  bio: string | null;
  niche: string | null;
  location: string | null;
  avatarUrl: string | null;
  instagramUrl: string | null;
  youtubeUrl: string | null;
  tiktokUrl: string | null;
  followers: number | null;
  engagementRate: number | null;
  averageLikes: number | null;
  averageComments: number | null;
  totalReach: number | null;
  isVerified: boolean;
  isInstagramVerified: boolean;
  instagramVerification: "verified_connected" | "unverified_manual" | "not_added";
  metricsShared: boolean;
  metrics?: {
    followers: number;
    engagementRate: number;
    averageLikes: number;
    averageComments: number;
    totalReach: number;
    recordedAt: string;
  }[];
  createdAt: string;
  updatedAt: string;
}

function formatFollowers(count: number): string {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(count);
}

export default function CreatorProfilePage() {
  const { username } = useParams();
  const usernameStr = Array.isArray(username) ? username[0] : username ?? "";
  const [profile, setProfile] = useState<CreatorProfile | null>(null);
  const [loading, setLoading] = useState(!usernameStr);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadProfile() {
      try {
        setLoading(true);
        setError("");
        const res = await fetch(`/api/creators/${encodeURIComponent(usernameStr)}`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (!res.ok) {
          throw new Error("Creator profile not found.");
        }
        const json = await res.json();
        if (!cancelled) setProfile(json.profile ?? null);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unable to load profile.");
          setProfile(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadProfile();
    return () => {
      cancelled = true;
    };
  }, [usernameStr]);

  if (loading) {
    return (
      <div className="px-6 py-8 lg:px-8">
        <h1 className="text-2xl font-display font-extrabold tracking-tight text-[var(--color-ink)] mb-6 flex items-center gap-2">
          <span className="flex h-8 w-12 items-center justify-center rounded-full bg-[var(--color-paper-2)] text-[var(--color-accent)] font-semibold text-sm">
            👤
          </span>
          Creator Profile
        </h1>
        <div className="flex flex-col gap-4">
          <div className="h-10 w-10 rounded-full bg-[var(--color-paper-2)] animate-pulse" />
          <div className="h-4 w-1/2 rounded bg-[var(--color-paper-2)] animate-pulse" />
          <div className="h-3 w-1/3 rounded bg-[var(--color-paper-3)] animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="px-6 py-8 lg:px-8">
        <h1 className="text-2xl font-display font-extrabold tracking-tight text-[var(--color-ink)] mb-6">Creator Profile</h1>
        <div className="max-w-md rounded-card border border-[var(--color-error)] bg-[var(--color-error)]/10 p-8 text-center">
          <p className="font-semibold text-[var(--color-ink)]">{error || "Creator profile not found."}</p>
          <Link
            href="/dashboard/creator/rankings"
            className="mt-4 inline-flex items-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-accent-soft)] px-4 py-2 text-xs font-display font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent)]"
          >
            Back to rankings
            <ArrowRight className="w-3 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  const sortedMetrics = (profile.metrics ?? [])
    .slice()
    .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
  const latest = sortedMetrics[0];
  const previous = sortedMetrics[1];
  const growth =
    latest && previous && previous.followers && previous.followers > 0
      ? ((latest.followers - previous.followers) / previous.followers) * 100
      : null;

  const initials = (profile.displayName ?? profile.name)
    .split(" ")
    .map((p) => p.charAt(0))
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const socialLinks = [
    { label: "Instagram", url: profile.instagramUrl, icon: "📷" },
    { label: "YouTube", url: profile.youtubeUrl, icon: "▶" },
    { label: "TikTok", url: profile.tiktokUrl, icon: "🎵" },
  ].filter((s): s is { label: string; url: string; icon: string } => Boolean(s.url));

  return (
    <div className="creator-profile-editorial px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="creator-profile-hero flex flex-col lg:flex-row lg:items-start gap-6 mb-8">
        <div className="flex-shrink-0">
          {profile.avatarUrl ? (
            <SafeAvatar
              src={profile.avatarUrl}
              alt={`${profile.displayName ?? profile.name} profile`}
              width={120}
              height={120}
              className="h-30 w-30 rounded-full object-cover border border-[var(--color-rule)]"
            />
          ) : (
            <div className="h-30 w-30 rounded-full bg-[var(--color-accent-soft)] flex items-center justify-center text-3xl font-semibold text-[var(--color-accent)] border border-[var(--color-rule)]">
              {initials}
            </div>
          )}
        </div>
        <div className="flex-1">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-2">
            <div>
              <h1 className="text-3xl font-display font-extrabold text-[var(--color-ink)]">
                {profile.displayName ?? profile.name}
              </h1>
              {profile.username && (
                <p className="text-lg font-semibold text-[var(--color-accent)]">@{profile.username}</p>
              )}
              {profile.instagramUsername && !profile.username && <p className="text-lg font-semibold text-[var(--color-accent)]">@{profile.instagramUsername}</p>}
            </div>
            {profile.isVerified && (
              <span className="flex items-center gap-1.5 rounded-full border border-[var(--color-accent)] bg-[var(--color-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-accent)] shadow-sm">
                <span className="h-3 w-3 rounded-full bg-[var(--color-accent)]"></span>
                Yinstatop verified
              </span>
            )}
          </div>
          <span className={`mb-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${profile.isInstagramVerified ? "bg-emerald-50 text-emerald-800" : profile.instagramUrl ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>
            {profile.isInstagramVerified ? "Instagram connected · ownership verified" : profile.instagramUrl ? "Manual profile · unverified" : "Instagram not added"}
          </span>
          {profile.niche && (
            <p className="text-sm text-[var(--color-muted)] mb-2">
              <span className="font-semibold text-[var(--color-ink)]">Niche:</span>{" "}
              {profile.niche}
            </p>
          )}
          {profile.location && (
            <p className="text-sm text-[var(--color-muted)] mb-4">
              <span className="font-semibold text-[var(--color-ink)]">Location:</span>{" "}
              {profile.location}
            </p>
          )}
          {profile.bio && (
            <p className="text-sm leading-6 text-[var(--color-muted)] mb-4">{profile.bio}</p>
          )}
          {socialLinks.length > 0 && (
            <div className="flex flex-wrap gap-3">
              {socialLinks.map((s) => (
                <a key={s.label} href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-3 py-2 text-xs font-semibold text-[var(--color-accent)] hover:underline">
                  <span className="text-sm text-[var(--color-ink)]">{s.label}</span>Open
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm mb-6">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--color-accent)]" />
              Creator Statistics
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">
                  Followers
                </p>
                <p className="text-2xl font-display font-extrabold text-[var(--color-ink)]">
                  {profile.followers === null ? "Unavailable" : profile.followers.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">
                  Engagement rate
                </p>
                <p className="text-2xl font-display font-extrabold text-[var(--color-ink)]">
                  {profile.engagementRate == null ? profile.isInstagramVerified && !profile.metricsShared ? "Not shared" : "Unavailable" : `${profile.engagementRate.toFixed(2)}%`}
                </p>
              </div>
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">
                  Avg. likes
                </p>
                <p className="text-2xl font-display font-extrabold text-[var(--color-ink)]">
                  {profile.averageLikes?.toLocaleString() ?? "Not shared"}
                </p>
              </div>
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">
                  Avg. comments
                </p>
                <p className="text-2xl font-display font-extrabold text-[var(--color-ink)]">
                  {profile.averageComments?.toLocaleString() ?? "Not shared"}
                </p>
              </div>
              {profile.totalReach !== null && (
                <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                  <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">
                    Total reach
                  </p>
                  <p className="text-2xl font-display font-extrabold text-[var(--color-ink)]">
                    {formatFollowers(profile.totalReach)}
                  </p>
                </div>
              )}
              {growth !== null && growth !== undefined && (
                <div className="mt-4 flex items-center gap-2 p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                  <span
                    className={`text-xs font-semibold ${growth !== null && growth !== undefined ? (growth >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-error)]") : "text-[var(--color-muted)]"}`}
                  >
                    {growth !== null && growth !== undefined ? (growth >= 0 ? "↗" : "↘") : "—"}
                    {growth !== null && growth !== undefined ? Math.abs(growth).toFixed(1) + "%" : ""}
                  </span>
                  <span className="text-xs text-[var(--color-muted)]">
                    Growth vs previous period
                  </span>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm mb-6">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--color-accent)]" />
              Creator Profile Summary
            </h2>

            {profile?.bio ? (
              <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4">
                <p className="text-sm text-[var(--color-ink)]">{profile.bio}</p>
              </div>
            ) : (
              <p className="text-sm text-[var(--color-muted)]">No biography provided.</p>
            )}
            <p className="mt-3 text-sm text-[var(--color-muted)]">
              <span className="font-semibold text-[var(--color-ink)]">Member since:</span>{" "}
              {new Date(profile.createdAt).toLocaleDateString(undefined, {
                year: "numeric",
                month: "long",
              })}
            </p>
          </section>

          <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">
              Top Performing Content
            </h2>
            <p className="text-sm text-[var(--color-muted)]">
              Content performance data is not stored yet. Connect your social accounts to surface your top posts here.
            </p>
          </section>
        </div>

        <div className="lg:col-span-1">
          <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm sticky top-24">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Statistics</h2>
            <div className="space-y-4">
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">
                  Followers
                </p>
                <p className="text-lg font-bold text-[var(--color-ink)]">
                  {profile.followers === null ? "Unavailable" : profile.followers.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">
                  Engagement rate
                </p>
                <p className="text-lg font-bold text-[var(--color-ink)]">
                  {profile.engagementRate == null ? "Not shared" : `${profile.engagementRate.toFixed(2)}%`}
                </p>
              </div>
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">
                  Total reach
                </p>
                <p className="text-lg font-bold text-[var(--color-ink)]">
                  {profile.totalReach !== null ? formatFollowers(profile.totalReach) : "—"}
                </p>
              </div>
              <div className="p-3 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider">
                  Verification
                </p>
                <p className="text-lg font-bold text-[var(--color-ink)]">
                {profile.isInstagramVerified ? "Instagram connected · ownership verified" : profile.instagramUrl ? "Manual Instagram profile · unverified" : "Instagram not connected"}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Social Links</h2>
            {socialLinks.length > 0 ? (
              <ul className="space-y-3">
                {socialLinks.map((s) => (
                  <li key={s.label} className="flex items-center justify-between p-3 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                    <span className="text-sm text-[var(--color-ink)]">{s.label}</span>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[var(--color-accent)] hover:underline"
                    >
                      Open
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[var(--color-muted)]">No social links added.</p>
            )}
          </section>
        </div>
      </div>

      <div className="mt-8 flex justify-center">
        <Link
          href="/dashboard/creator/rankings"
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper)] px-4 py-2.5 text-sm font-display font-semibold text-[var(--color-accent)] shadow-sm transition hover:bg-[var(--color-paper-2)] hover:border-[var(--color-accent)]"
        >
          Back to rankings
          <ArrowRight className="w-3 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
