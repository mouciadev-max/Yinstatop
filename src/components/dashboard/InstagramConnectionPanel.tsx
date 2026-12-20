"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import SafeAvatar from "@/components/shared/SafeAvatar";
import InstagramOAuthLink from "@/components/instagram/InstagramOAuthLink";
import ManualInstagramProfileForm from "@/components/dashboard/ManualInstagramProfileForm";
import { instagramConnectionNotice } from "@/lib/instagram/connection-notice";

type Account = {
  username: string;
  accountType: string | null;
  profilePictureUrl: string | null;
  status: "CONNECTED" | "REAUTH_REQUIRED" | "DISCONNECTED";
  lastSuccessfulSyncAt: string | null;
  lastSyncStatus: string | null;
  lastSyncAt: string | null;
  lastSyncErrorCategory: string | null;
  shareInsightsWithBrands: boolean;
  publicRankingEnabled: boolean | null;
  metrics: { followers: number | null; following: number | null; mediaCount: number | null; reach: number | null; views: number | null; likes: number | null; comments: number | null; shares: number | null; saves: number | null; totalInteractions: number | null; syncedAt: string | null } | null;
  metricsFresh: boolean;
};
type ManualProfile = { username: string; profileUrl: string | null; followers: number | null; observedAt: string | null; verificationStatus: string; source: "SELF_REPORTED" } | null;

async function responseError(response: Response, fallback: string) {
  try {
    const body = await response.json();
    return typeof body.error === "string" ? body.error : fallback;
  } catch {
    return fallback;
  }
}

export default function InstagramConnectionPanel() {
  const router = useRouter();
  const outcome = useSearchParams().get("instagram");
  const [account, setAccount] = useState<Account | null>(null);
  const [manualProfile, setManualProfile] = useState<ManualProfile>(null);
  const [configured, setConfigured] = useState(false);
  const [configurationIssues, setConfigurationIssues] = useState<string[]>([]);
  const [deployment, setDeployment] = useState<{ commit: string | null; stablePreviewOrigin: string | null; stablePreviewCallback: string | null } | null>(null);
  const [statusLoaded, setStatusLoaded] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const refreshInFlight = useRef(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/instagram/status", {
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(await responseError(response, "Instagram connection status is unavailable."));
      const data = await response.json();
      setAccount(data.account ?? null);
      setManualProfile(data.manualProfile ?? null);
      const stableOrigin = data.deployment?.stablePreviewOrigin;
      const onStableOrigin = !stableOrigin || window.location.origin === stableOrigin;
      setConfigured(Boolean(data.configured) && onStableOrigin);
      setConfigurationIssues([
        ...(Array.isArray(data.configurationIssues) ? data.configurationIssues : []),
        ...(!onStableOrigin ? ["Open the stable Preview and sign in there before connecting Instagram."] : []),
      ]);
      setDeployment(data.deployment ?? null);
      setStatusLoaded(true);
    } catch (error) {
      setAccount(null);
      setConfigured(false);
      setStatusLoaded(false);
      throw error;
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      void load().catch((error) => {
        if (active) {
          setStatusLoading(false);
          setMessage(error instanceof Error ? error.message : "Could not load Instagram connection status. Retry to check it again.");
        }
      });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [load, outcome]);

  useEffect(() => {
    const notice = instagramConnectionNotice(outcome, statusLoaded ? account?.status ?? null : undefined);
    if (notice) {
      const timer = window.setTimeout(() => setMessage(notice), 0);
      return () => window.clearTimeout(timer);
    }
  }, [outcome, statusLoaded, account?.status]);

  useEffect(() => {
    if (account?.lastSyncStatus !== "RUNNING") return;
    const poll = window.setInterval(() => { void load().catch(() => undefined); }, 2500);
    return () => window.clearInterval(poll);
  }, [account?.lastSyncStatus, load]);

  async function refresh() {
    if (refreshInFlight.current) return;
    refreshInFlight.current = true;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/instagram/sync", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
        // Allow the complete 60-second server execution window and network overhead.
        signal: AbortSignal.timeout(70_000),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const serverError = typeof data?.error === "string" ? data.error : null;
        const fallback = response.status === 401
          ? "Your Creator session expired. Reload Settings and sign in again."
          : response.status === 409
            ? "A synchronization is already in progress. Wait for it to finish, then retry."
            : response.status === 429
              ? "A synchronization ran recently. Try again later."
              : data?.reason === "reauth_required"
                ? "Meta authorization has expired or been revoked. Reconnect Instagram to refresh analytics."
                : `Unable to refresh Instagram analytics (HTTP ${response.status}).`;
        throw new Error(serverError ?? fallback);
      }
      if (!data || data.ok !== true) throw new Error("The sync endpoint returned an unexpected response. Check the latest sync status before retrying.");
      setMessage(
        data.reason === "partial"
          ? "Analytics refreshed with some unavailable metrics."
          : "Analytics refreshed."
      );
      await load().catch(() => setMessage("Analytics refreshed, but the connection status could not be reloaded."));
      router.refresh();
    } catch (cause) {
      setMessage(cause instanceof Error && cause.name === "TimeoutError"
        ? "The request took longer than expected. Check the current synchronization status before retrying."
        : cause instanceof Error ? cause.message : "Unable to refresh Instagram analytics.");
      await load().catch(() => undefined);
    } finally {
      refreshInFlight.current = false;
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/instagram/disconnect", {
        method: "POST",
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(await responseError(response, "Unable to disconnect Instagram."));
      setAccount(null);
      setMessage("Instagram disconnected.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Unable to disconnect Instagram.");
    } finally {
      setBusy(false);
    }
  }

  async function setVisibility(value: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/instagram/visibility", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shareInsightsWithBrands: value }),
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(await responseError(response, "Unable to update analytics sharing."));
      await load();
      setMessage("Analytics sharing preference updated.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Unable to update analytics sharing.");
    } finally {
      setBusy(false);
    }
  }

  async function setPublicRanking(enabled: boolean) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/instagram/public-ranking", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
        signal: AbortSignal.timeout(12_000),
      });
      if (!response.ok) throw new Error(await responseError(response, "Unable to update public ranking visibility."));
      await load();
      setMessage(enabled ? "Public rankings can show your eligible profile and metrics." : "Your profile has been removed from public rankings.");
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Unable to update public ranking visibility.");
    } finally {
      setBusy(false);
    }
  }

  const lastSyncDescription = account?.lastSyncStatus === "PARTIAL"
    ? `Last sync was partial${account.lastSyncAt ? ` (${new Date(account.lastSyncAt).toLocaleString()})` : ""}; some metrics are unavailable.`
    : account?.lastSyncStatus === "FAILED"
      ? `Last sync failed${account.lastSyncAt ? ` (${new Date(account.lastSyncAt).toLocaleString()})` : ""}.`
      : account?.lastSyncStatus === "REAUTH_REQUIRED"
        ? "Reconnect required to synchronize analytics."
        : account?.lastSyncStatus === "SUCCESS"
          ? "Latest sync completed."
          : "Analytics sync pending.";

  return (
    <section className="max-w-4xl rounded-2xl border border-[var(--color-rule)] bg-[var(--color-paper)] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-semibold text-[var(--color-ink)]">Instagram analytics</h2>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Connect your professional Instagram account so Yinstatop can import your profile, posts and performance analytics. Meta may ask you to select the business portfolio that owns your Instagram account. Yinstatop never receives your Instagram password.
          </p>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            You can continue using Yinstatop with your personal Instagram account. Switch to a professional account to unlock verified analytics and automatic rankings.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold">
            <Link className="text-[var(--color-accent)] hover:underline" href="/dashboard/creator">Continue without connecting</Link>
            <Link className="text-[var(--color-accent)] hover:underline" href="/dashboard/creator/profile">Add Instagram username manually</Link>
            <a className="text-[var(--color-accent)] hover:underline" href="https://help.instagram.com/502981923235522" target="_blank" rel="noopener noreferrer">Learn how to switch to a professional account</a>
          </div>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${account?.status === "CONNECTED" && account.lastSyncStatus !== "FAILED" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
          {statusLoading ? "Checking status" : !statusLoaded ? "Status unavailable" : (!account || account.status === "DISCONNECTED") ? manualProfile ? "Self-reported only" : "Not connected" : account.status === "REAUTH_REQUIRED" || account.lastSyncStatus === "REAUTH_REQUIRED" ? "Reauthorization required" : account.lastSyncStatus === "RUNNING" ? "Synchronizing" : account.lastSyncStatus === "FAILED" ? "Sync failed" : account.status === "CONNECTED" ? "Connected" : "Not connected"}
        </span>
      </div>

      {account && (
        <div className="mt-4 flex items-center gap-3 rounded-xl bg-white p-3">
          <SafeAvatar src={account.profilePictureUrl} alt={`${account.username} Instagram profile`} width={40} height={40} className="h-10 w-10 rounded-full object-cover" />
          <div>
            <p className="text-sm font-semibold">@{account.username}</p>
            {account.lastSuccessfulSyncAt && <p className="mt-1 text-xs text-[var(--color-muted)]">Last successful synchronization: {new Date(account.lastSuccessfulSyncAt).toLocaleString()}</p>}
            <p className="text-xs text-[var(--color-muted)]">{account.accountType ?? "Professional account"} · {lastSyncDescription}</p>
          </div>
        </div>
      )}

      {account && account.status !== "DISCONNECTED" && account.metrics && <div className="mt-4 rounded-xl border border-[var(--color-rule)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Meta-verified snapshot</p><p className={`text-xs ${account.metricsFresh ? "text-[var(--color-muted)]" : "font-semibold text-amber-800"}`}>{account.metricsFresh ? "Updated by a recent successful sync" : "Previous snapshot · not freshly synchronized"}{account.metrics.syncedAt ? ` · ${new Date(account.metrics.syncedAt).toLocaleString()}` : ""}</p></div>
        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-5">{([ ["Followers", account.metrics.followers], ["Following", account.metrics.following], ["Media", account.metrics.mediaCount], ["Reach", account.metrics.reach], ["Views", account.metrics.views], ["Likes", account.metrics.likes], ["Comments", account.metrics.comments], ["Shares", account.metrics.shares], ["Saves", account.metrics.saves], ["Interactions", account.metrics.totalInteractions] ] as Array<[string, number | null]>).map(([label, value]) => <div key={label} className="rounded-lg bg-[var(--color-paper-2)] p-2.5"><dt className="text-[11px] text-[var(--color-muted)]">{label}</dt><dd className="mt-1 text-sm font-semibold text-[var(--color-ink)]">{value === null ? "Unavailable" : value.toLocaleString()}</dd></div>)}</dl>
        {!account.metricsFresh && <p className="mt-3 text-xs text-amber-800">These values are from the last successful Meta sync; they are not presented as freshly updated.</p>}
      </div>}

      {(!account || account.status === "DISCONNECTED") && manualProfile && <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-semibold text-amber-900">@{manualProfile.username} · Self-reported — not verified by Instagram</p>
        {manualProfile.followers !== null && <p className="mt-1 text-sm text-amber-900">Follower count: {manualProfile.followers.toLocaleString()}{manualProfile.observedAt ? ` · entered ${new Date(manualProfile.observedAt).toLocaleDateString()}` : ""}</p>}
        <p className="mt-1 text-xs text-amber-800">Manual values do not appear as Meta analytics and are excluded from verified rankings.</p>
      </div>}

      <div className="mt-4 flex flex-wrap gap-2">
        {statusLoaded && !account && configured && (
          <InstagramOAuthLink className="rounded-xl bg-[#7545ED] px-4 py-2.5 text-sm font-semibold text-white">{manualProfile ? "Connect Instagram to verify" : "Connect Instagram"}</InstagramOAuthLink>
        )}
        {statusLoaded && account?.status === "REAUTH_REQUIRED" && configured && (
          <InstagramOAuthLink className="rounded-xl bg-[#7545ED] px-4 py-2.5 text-sm font-semibold text-white">Reconnect Instagram</InstagramOAuthLink>
        )}
        {statusLoaded && account?.status === "DISCONNECTED" && configured && <InstagramOAuthLink className="rounded-xl bg-[#7545ED] px-4 py-2.5 text-sm font-semibold text-white">Connect Instagram</InstagramOAuthLink>}
        {account?.status === "CONNECTED" && (
          <>
            <button type="button" disabled={busy || account.lastSyncStatus === "RUNNING"} onClick={() => void refresh()} className="rounded-xl bg-[#7545ED] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {account.lastSyncStatus === "RUNNING" ? "Synchronizing?" : busy ? "Refreshing?" : account.lastSyncStatus === "FAILED" ? "Retry sync" : "Refresh analytics"}
            </button>
            <button type="button" disabled={busy} onClick={() => void disconnect()} className="rounded-xl border border-[var(--color-rule)] px-4 py-2.5 text-sm font-semibold disabled:opacity-50">Disconnect</button>
          </>
        )}
        {!statusLoaded && !statusLoading ? (
          <button type="button" onClick={() => { setStatusLoading(true); setMessage(""); void load().then(() => setMessage("")).catch(() => setMessage("Could not load Instagram connection status. Retry to check it again.")); }} className="rounded-xl border border-[var(--color-rule)] px-4 py-2.5 text-sm font-semibold">Retry status check</button>
        ) : null}
      </div>

      {configured && !account && <p className="mt-3 text-xs text-[var(--color-muted)]">Connect an Instagram professional account using a business portfolio you can access. You do not need to join Yinstatop’s portfolio.</p>}

      {(!account || account.status === "DISCONNECTED") && statusLoaded && <div className="mt-5"><ManualInstagramProfileForm key={`${manualProfile?.username ?? "new"}:${manualProfile?.followers ?? "none"}`} initialUsername={manualProfile?.username} initialFollowers={manualProfile?.followers} onSaved={() => { void load(); }} /></div>}

      {account && (
        <label className="mt-5 flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1" checked={account.shareInsightsWithBrands} disabled={busy} onChange={(event) => void setVisibility(event.target.checked)} />
          <span>
            <span className="font-medium">Share selected Instagram analytics with brands</span>
            <span className="mt-0.5 block text-xs text-[var(--color-muted)]">Signed-in Brands can see the selected analytics when you enable sharing.</span>
          </span>
        </label>
      )}

      {account && typeof account.publicRankingEnabled === "boolean" && (
        <label className="mt-5 flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1" checked={account.publicRankingEnabled} disabled={busy || (!account.publicRankingEnabled && account.status !== "CONNECTED")} onChange={(event) => void setPublicRanking(event.target.checked)} />
          <span>
            <span className="font-medium">Show my profile in public rankings</span>
            <span className="mt-0.5 block text-xs text-[var(--color-muted)]">Anyone can see your display name, profile image, Instagram username, niche, verified followers and engagement, and any available Yinstatop Score and rank.</span>
          </span>
        </label>
      )}

      {statusLoaded && !configured && <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900" role="status"><p className="font-semibold">Instagram connection unavailable</p><p>Contact the deployment administrator to enable Instagram authorization.</p>{configurationIssues.length > 0 && <ul className="mt-2 list-disc pl-5">{configurationIssues.map(issue => <li key={issue}>{issue}</li>)}</ul>}</div>}
      {deployment?.stablePreviewOrigin && <details className="mt-3 text-xs text-[var(--color-muted)]"><summary className="cursor-pointer font-semibold">Preview connection configuration</summary><p className="mt-2 break-all">Stable origin: {deployment.stablePreviewOrigin}</p><p className="break-all">Meta callback: {deployment.stablePreviewCallback}</p><p className="break-all">Deployed commit: {deployment.commit ?? "Unavailable"}</p><a className="mt-2 inline-block font-semibold underline" href={`${deployment.stablePreviewOrigin}/dashboard/creator/settings`}>Open Creator Settings on the stable Preview</a></details>}
      {message && <p role="status" className="mt-3 text-sm text-[var(--color-muted)]">{message}</p>}
    </section>
  );
}
