"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Users, Plus, ChevronRight } from "lucide-react";

interface CreatorProfileData {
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
  averageComments: number | null;
  totalReach: number | null;
  shareInsights: boolean;
  isVerified: boolean;
  isInstagramVerified: boolean;
  growthPercentage?: number | null;
  createdAt: string;
  updatedAt: string;
}

interface CreatorProfileActionsProps {
  profile: CreatorProfileData;
  growth: number | null;
}

export function CreatorProfileActions({ profile, growth }: CreatorProfileActionsProps) {
  const router = useRouter();
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [inviteCreator, setInviteCreator] = useState<CreatorProfileData | null>(null);
  const [campaigns, setCampaigns] = useState<{ id: string; title: string }[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
  const [inviteMessage, setInviteMessage] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadSaved() {
      try {
        const res = await fetch("/api/brand/saved-creators", {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) {
          const savedSet = new Set(data.savedCreators.map((s: { creatorId: string }) => s.creatorId));
          setIsSaved(savedSet.has(profile.id));
        }
      } catch {
        // Ignore
      }
    }
    loadSaved();
    return () => { cancelled = true; };
  }, [profile]);

  const toggleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      if (isSaved) {
        await fetch(`/api/brand/saved-creators?creatorId=${profile.id}`, {
          method: "DELETE",
          headers: { Accept: "application/json" },
        });
        setIsSaved(false);
      } else {
        const res = await fetch("/api/brand/saved-creators", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ creatorId: profile.id }),
        });
        if (!res.ok) throw new Error("Unable to save creator.");
        setIsSaved(true);
      }
    } catch {
      // Error handled silently
    } finally {
      setSaving(false);
    }
  };

  const handleMessage = () => {
    if (!profile) return;
    router.push(`/dashboard/brand/messages?creatorId=${encodeURIComponent(profile.id)}`);
  };

  const handleInvite = () => {
    if (!profile) return;
    setInviteCreator(profile);
    setInviteModalOpen(true);
  };

  useEffect(() => {
    if (inviteModalOpen && inviteCreator) {
      fetch("/api/brand/campaigns?status=PUBLISHED&limit=50", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      })
        .then((res) => res.json())
        .then((data) => setCampaigns(data.campaigns ?? []))
        .catch(() => {});
    }
  }, [inviteModalOpen, inviteCreator]);

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCreator || !selectedCampaign) return;
    setInviteLoading(true);
    setInviteError("");
    try {
      const res = await fetch("/api/brand/campaign-invitations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: selectedCampaign,
          creatorId: inviteCreator.id,
          message: inviteMessage.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Unable to send invitation.");
      }
      setInviteModalOpen(false);
      setInviteCreator(null);
      setSelectedCampaign(null);
      setInviteMessage("");
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : "Unable to send invitation.");
    } finally {
      setInviteLoading(false);
    }
  };

  return (
    <>
      <div className="lg:col-span-3">
        <section className="rounded-2xl border border-[var(--color-rule)] bg-white p-6 shadow-sm mb-6">
          <h2 className="text-base font-bold text-[var(--color-ink)] mb-4 flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--color-accent)]" />
            Creator Statistics
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4">
              <p className="text-xs font-semibold text-[var(--color-muted)]">Followers</p>
              <p className="text-2xl font-extrabold text-[var(--color-ink)]">
                {profile.followers == null ? "Unavailable" : profile.followers.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4">
              <p className="text-xs font-semibold text-[var(--color-muted)]">Engagement Rate</p>
              <p className="text-2xl font-extrabold text-[var(--color-ink)]">
                {profile.engagementRate == null ? profile.isInstagramVerified && !profile.shareInsights ? "Not shared" : "Unavailable" : `${profile.engagementRate.toFixed(2)}%`}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4">
              <p className="text-xs font-semibold text-[var(--color-muted)]">Avg. Likes</p>
              <p className="text-2xl font-extrabold text-[var(--color-ink)]">
                {profile.averageLikes == null ? profile.isInstagramVerified && !profile.shareInsights ? "Not shared" : "Unavailable" : profile.averageLikes.toLocaleString()}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4">
              <p className="text-xs font-semibold text-[var(--color-muted)]">Avg. Comments</p>
              <p className="text-2xl font-extrabold text-[var(--color-ink)]">
                {profile.averageComments == null ? profile.isInstagramVerified && !profile.shareInsights ? "Not shared" : "Unavailable" : profile.averageComments.toLocaleString()}
              </p>
            </div>
          </div>
          {profile.totalReach !== null && (
            <div className="mt-4 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] p-4">
              <p className="text-xs font-semibold text-[var(--color-muted)]">Total Reach</p>
              <p className="text-xl font-bold text-[var(--color-ink)]">{profile.totalReach.toLocaleString()}</p>
            </div>
          )}
          {growth !== null && growth !== undefined && (
            <div className="mt-4 flex items-center gap-2 p-3 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
              <span className={`text-xs font-semibold ${growth >= 0 ? "text-[var(--color-success)]" : "text-[var(--color-error)]"}`}>
                {growth >= 0 ? "+" : "-"} {Math.abs(growth).toFixed(1)}%
              </span>
              <span className="text-xs text-[var(--color-muted)]">Growth vs previous period</span>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--color-rule)] bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[var(--color-ink)] mb-4">About</h2>
          {profile.bio ? (
            <p className="text-sm leading-6 text-[var(--color-muted)]">{profile.bio}</p>
          ) : (
            <p className="text-sm text-[var(--color-muted)]">No biography provided.</p>
          )}
          <p className="mt-3 text-sm text-[var(--color-muted)]">
            <span className="font-semibold text-[var(--color-ink)]">Member since:</span>{" "}
            {new Date(profile.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long" })}
          </p>
        </section>
      </div>

      <div className="lg:col-span-1">
        <section className="rounded-2xl border border-[var(--color-rule)] bg-white p-6 shadow-sm sticky top-24">
          <h2 className="text-base font-bold text-[var(--color-ink)] mb-4">Actions</h2>
          <div className="space-y-3">
            <button
              onClick={handleInvite}
              disabled={inviteLoading}
              className={`flex w-full items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                campaigns.length === 0
                  ? "border-[var(--color-rule)] bg-white text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)]"
                  : "border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-accent)] hover:bg-[var(--color-accent)]/20"
              }`}
            >
              <span>
                {campaigns.length === 0 ? "No Campaigns Available" : "Invite to Campaign"}
              </span>
              <Plus className="w-4 h-4 text-[var(--color-accent)]" />
            </button>
            <button
              onClick={handleMessage}
              className="flex w-full items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-paper-2)]"
            >
              <Mail className="w-4 h-4 text-[var(--color-accent)]" />
              Send Message
            </button>
            <button
              onClick={() => toggleSave()}
              disabled={saving}
              className={`flex w-full items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                isSaved
                  ? "border-[var(--color-accent)] bg-[var(--color-accent)]/10 text-[var(--color-accent)]"
                  : "border-[var(--color-rule)] bg-white text-[var(--color-ink)] hover:bg-[var(--color-paper-2)]"
              }`}
            >
              <Users className="w-4 h-4" />
              {isSaved ? "Saved" : "Save Creator"}
            </button>
            <a
              href={profile.instagramUrl ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-paper-2)]"
            >
                <span>IG</span>
              View Instagram Profile
            </a>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[var(--color-rule)] bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-[var(--color-ink)] mb-4">Quick Stats</h2>
          <div className="space-y-4">
            <div className="p-3 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
              <p className="text-xs font-semibold text-[var(--color-muted)]">Total Reach</p>
              <p className="text-sm font-bold text-[var(--color-ink)]">
                {profile.totalReach !== null ? profile.totalReach.toLocaleString() : "N/A"}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
              <p className="text-xs font-semibold text-[var(--color-muted)]">Verification</p>
              <p className="text-sm font-bold text-[var(--color-ink)]">
                {profile.isInstagramVerified ? "Connected · ownership verified" : profile.instagramUrl ? "Manual profile · unverified" : "Instagram not added"}
              </p>
            </div>
            <div className="p-3 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
              <p className="text-xs font-semibold text-[var(--color-muted)]">Joined</p>
              <p className="text-sm font-bold text-[var(--color-ink)]">
                {new Date(profile.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short" })}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Invite Modal */}
      {inviteModalOpen && inviteCreator && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/40 " onClick={() => setInviteModalOpen(false)} />
          <div className="relative w-full max-w-md rounded-2xl border border-[var(--color-rule)] bg-white shadow-card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-[var(--color-ink)]">Invite to Campaign</h2>
              <button
                onClick={() => setInviteModalOpen(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--color-ink-2)] hover:bg-[var(--color-paper-2)] hover:text-[var(--color-ink)] transition-colors"
              >
                <ChevronRight className="w-4 h-4 rotate-180" />
              </button>
            </div>
            <div className="flex items-center gap-3 mb-6">
              <div className="h-12 w-12 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-semibold text-sm">
                {inviteCreator.displayName?.charAt(0) || inviteCreator.username?.charAt(0) || "?"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[var(--color-ink)] truncate">
                  {inviteCreator.displayName || inviteCreator.username}
                </p>
                <p className="text-xs text-[var(--color-muted)] truncate">@{inviteCreator.username}</p>
              </div>
            </div>
            {inviteError && (
              <div className="mb-4 rounded-xl border border-[var(--color-error)] bg-[var(--color-error)]/10 p-3">
                <p className="text-sm text-[var(--color-error)]">{inviteError}</p>
              </div>
            )}
            <form onSubmit={handleSendInvite} className="space-y-4">
              <div>
                <label className="block mb-2 text-xs font-semibold text-[var(--color-muted)]">
                  Select Campaign
                </label>
                <select
                  value={selectedCampaign || ""}
                  onChange={(e) => setSelectedCampaign(e.target.value || null)}
                  className="w-full h-10 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                  disabled={inviteLoading}
                >
                  <option value="">Choose a campaign</option>
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
                {campaigns.length === 0 && (
                  <p className="mt-2 text-xs text-[var(--color-muted)]">
                    No active campaigns. Create one first.
                  </p>
                )}
              </div>
              <div>
                <label className="block mb-2 text-xs font-semibold text-[var(--color-muted)]">
                  Personal Message (optional)
                </label>
                <textarea
                  value={inviteMessage}
                  onChange={(e) => setInviteMessage(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] text-sm text-[var(--color-ink)] outline-none focus:border-[var(--color-accent)] focus:ring-1 focus:ring-[var(--color-accent)] transition-colors"
                  placeholder="Add a personal note to this creator..."
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setInviteModalOpen(false)}
                  className="flex-1 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-ink-2)] transition hover:bg-[var(--color-paper-2)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviteLoading || !selectedCampaign}
                  className="flex-1 rounded-xl bg-[var(--color-accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-purple-200 transition disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[var(--color-accent-deep)] hover:shadow-purple-300"
                >
                  {inviteLoading ? "Sending..." : "Send Invitation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
