"use client";

import Link from "next/link";
import SafeAvatar from "@/components/shared/SafeAvatar";
import { ShieldCheck, User, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";

interface ProfileSummaryProps {
  profile: {
    id: string;
    username: string | null;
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
    isVerified: boolean;
    isInstagramVerified: boolean;
    rank?: number | null;
  } | null;
}

export default function ProfileSummary({ profile }: ProfileSummaryProps) {
  return (
    <motion.div
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="rounded-2xl border border-[var(--color-rule)] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <h2 className="mb-5 flex items-center gap-2 text-base font-semibold text-[var(--color-ink)]">
        <User className="w-4 h-4 text-[var(--color-accent)]" />
        Creator Profile Summary
      </h2>

      <div className="flex items-center gap-4 mb-4">
        <div className="relative">
          {profile?.avatarUrl ? (
            <SafeAvatar
              src={profile.avatarUrl}
              alt={`${profile.displayName || profile.name} profile`}
              width={48}
              height={48}
              className="h-12 w-12 rounded-full object-cover border-2 border-[var(--color-rule-2)] shadow-sm"
              priority
            />
          ) : (
            <div className="h-12 w-12 rounded-full bg-[var(--color-accent)] flex items-center justify-center text-[var(--color-accent-ink)] font-semibold text-sm shadow-sm">
              {(profile?.displayName || profile?.name || "Creator").charAt(0).toUpperCase()}
            </div>
          )}
          {profile?.isVerified && (
            <div className="absolute -right-1 -bottom-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-paper)] border-2 border-[var(--color-accent)]">
              <ShieldCheck className="w-2.5 h-2.5 text-[var(--color-accent)]" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
          <p className="text-sm font-semibold leading-tight text-[var(--color-ink)]">
              {profile?.displayName || profile?.name || "Creator"}
            </p>
            {profile?.isVerified && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--color-accent)] text-[10px] font-bold text-[var(--color-accent-ink)]">
                ✓
              </span>
            )}
          </div>
          {profile?.username && (
            <p className="text-xs text-[var(--color-muted)] leading-tight">
              @{profile.username}
            </p>
          )}
        </div>
      </div>

      {profile?.niche && (
        <p className="text-sm text-[var(--color-muted)] mb-3">
          <span className="font-semibold text-[var(--color-ink)]">Niche:</span>{" "}
          {profile.niche}
        </p>
      )}
      {profile?.location && (
        <p className="text-sm text-[var(--color-muted)] mb-3">
          <span className="font-semibold text-[var(--color-ink)]">Location:</span>{" "}
          {profile.location}
        </p>
      )}
      {profile?.bio && (
        <p className="text-sm text-[var(--color-muted)] line-clamp-2 mb-4">{profile.bio}</p>
      )}

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--background)] p-3">
          <p className="text-xs font-semibold text-[var(--color-muted)]">
            Followers
          </p>
          <p className="text-sm font-bold text-[var(--color-ink)]">
            {profile?.followers == null ? "Unavailable" : profile.followers.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--background)] p-3">
          <p className="text-xs font-semibold text-[var(--color-muted)]">
            Engagement rate
          </p>
          <p className="text-sm font-bold text-[var(--color-ink)]">
            {profile?.engagementRate == null ? "Unavailable" : `${profile.engagementRate.toFixed(2)}%`}
          </p>
        </div>
        {profile?.rank !== null && profile?.rank !== undefined && (
          <div className="col-span-2 rounded-xl border border-[var(--color-rule)] bg-[var(--background)] p-3">
            <p className="text-xs font-semibold text-[var(--color-muted)]">
              Creator ranking
            </p>
            <p className="text-sm font-bold text-[var(--color-ink)]">#{profile.rank}</p>
          </div>
        )}
      </div>

      {profile?.instagramUrl && !profile.isInstagramVerified && (
        <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          Manually submitted Instagram profile · unverified. Connect the account to verify ownership and unlock authorized analytics.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { key: "instagramUrl" as const, label: "Instagram", icon: "IG" },
          { key: "youtubeUrl" as const, label: "YouTube", icon: "YT" },
          { key: "tiktokUrl" as const, label: "TikTok", icon: "TT" },
        ].filter((s) => profile?.[s.key]).map((s) => (
          <a
            key={s.key}
            href={profile?.[s.key] ?? "#"}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-xl border border-[var(--color-rule)] bg-white px-3 py-2 text-xs font-semibold text-[var(--color-ink-2)] transition hover:border-[var(--color-rule-2)] hover:bg-[var(--color-paper-2)]"
          >
            <span>{s.icon}</span>
            <span>{s.label}</span>
          </a>
        ))}
      </div>

      <Link
        href={`/dashboard/creator/profile/${profile?.id ?? "me"}`}
        className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-xs font-semibold text-[var(--color-ink-2)] transition hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
      >
        View Profile
        <ArrowRight className="w-3.5 h-3.5" />
      </Link>
    </motion.div>
  );
}
