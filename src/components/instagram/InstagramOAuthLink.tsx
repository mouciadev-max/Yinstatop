"use client";

import { useEffect, useRef, useState } from "react";

const AUTH_PATH = "/api/auth/instagram";
const POLL_MS = 500;
const POPUP_TIMEOUT_MS = 5 * 60_000;

/** Opens Meta from a user gesture and hands the completed same-origin result back to this tab. */
export default function InstagramOAuthLink({ className, children }: { className: string; children: React.ReactNode }) {
  const popupRef = useRef<Window | null>(null);
  const timerRef = useRef<number | null>(null);
  const [status, setStatus] = useState("");
  const [timedOut, setTimedOut] = useState(false);
  const [guidanceOpen, setGuidanceOpen] = useState(false);

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
  }, []);

  function start() {
    setGuidanceOpen(true);
  }

  function launchMeta() {
    setGuidanceOpen(false);
    setStatus("");
    setTimedOut(false);
    const popup = window.open(AUTH_PATH, "yinstatop-instagram-login", "popup,width=600,height=760,resizable=yes,scrollbars=yes");
    if (!popup) {
      // Hard navigation is required so the route handler's external 307 is followed by the browser.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(AUTH_PATH);
      return;
    }
    popupRef.current = popup;
    const startedAt = Date.now();
    setStatus("Connecting to Meta. Waiting for your authorization…");
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      const current = popupRef.current;
      if (!current || current.closed) {
        if (timerRef.current !== null) window.clearInterval(timerRef.current);
        timerRef.current = null;
        popupRef.current = null;
        setStatus("Authorization window closed. You can try again or continue in this tab.");
        return;
      }
      if (Date.now() - startedAt > POPUP_TIMEOUT_MS) {
        window.clearInterval(timerRef.current!);
        timerRef.current = null;
        setTimedOut(true);
        setStatus("Authorization is taking longer than expected. Continue in this tab to finish.");
        return;
      }
      try {
        if (current.location.origin !== window.location.origin) return;
        const path = current.location.pathname;
        // Keep account selection and email-verification onboarding interactive in the popup.
        if (path === "/instagram/select-account" || path === "/verify-email") return;
        // Do not close a callback that is still exchanging or persisting its code.
        if (path === "/api/auth/instagram" || path.startsWith("/api/auth/instagram/")) return;
        if (!["/dashboard/creator/settings", "/login", "/dashboard/brand"].includes(path)) return;
        const destination = current.location.href;
        window.clearInterval(timerRef.current!);
        timerRef.current = null;
        current.close();
        popupRef.current = null;
        // A full same-origin navigation reloads the persisted connection even if
        // Settings was already open with exactly the same callback outcome.
        window.location.assign(destination);
      } catch {
        // Cross-origin access is expected while Meta owns the popup.
      }
    }, POLL_MS);
  }

  function continueInThisTab() {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    popupRef.current?.close();
    popupRef.current = null;
    // Hard navigation is required so the route handler's external 307 is followed by the browser.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(AUTH_PATH);
  }

  return <>
    <span className="inline-flex w-full flex-col items-stretch">
      <a href={AUTH_PATH} className={className} onClick={(event) => { event.preventDefault(); start(); }}>{children}</a>
      {status && <span className="mt-2 text-center text-xs text-[#777187]" role="status">{status}</span>}
      {timedOut && <button type="button" className="mt-2 text-center text-xs font-semibold text-[#7545ED] underline" onClick={continueInThisTab}>Continue in this tab</button>}
    </span>
    {guidanceOpen && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/45 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setGuidanceOpen(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="instagram-connect-title" className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 text-[#171326] shadow-2xl sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#7545ED]">Before you continue</p>
        <h2 id="instagram-connect-title" className="mt-2 text-xl font-bold">Connect your Instagram account</h2>
        <ul className="mt-4 space-y-3 text-sm leading-6 text-[#625B73]">
          <li>Use an eligible Instagram professional account (Creator or Business) for API analytics.</li>
          <li>Meta may ask you to choose the Business Portfolio that owns or manages your Instagram account. Select your own portfolio and account.</li>
          <li>You are authorizing access to your assets; you are <strong className="text-[#171326]">not joining Yinstatop’s portfolio</strong>.</li>
          <li>Meta handles your sign-in. <strong className="text-[#171326]">Yinstatop never receives your Instagram password.</strong></li>
          <li>You can cancel the Meta flow and connect later from Creator Settings.</li>
        </ul>
        <details className="mt-5 rounded-xl border border-purple-100 bg-purple-50/60 p-4 text-sm text-[#625B73]">
          <summary className="cursor-pointer font-semibold text-[#7545ED]">Need help?</summary>
          <div className="mt-2 space-y-2 leading-5"><p>Make sure the Instagram account is set to Creator or Business and that you can access the portfolio that owns or manages it. If the account does not appear, ask its portfolio administrator to grant you access, then restart Connect Instagram.</p><a href="https://help.instagram.com/502981923235522" target="_blank" rel="noopener noreferrer" className="font-semibold text-[#7545ED] underline">Learn about professional Instagram accounts</a></div>
        </details>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={() => setGuidanceOpen(false)} className="min-h-11 rounded-xl border border-purple-100 px-4 text-sm font-semibold text-[#625B73]">Cancel</button>
          <button type="button" onClick={launchMeta} className="min-h-11 rounded-xl bg-[#7545ED] px-4 text-sm font-semibold text-white">Continue to Meta</button>
        </div>
      </section>
    </div>}
  </>;
}
