"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

export default function EmailCodeLoginPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);
  useEffect(() => {
    if (!cooldown) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);
  async function sendCode() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/auth/email-code/request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Request failed.");
      setSent(true); setCooldown(60); setMessage(result.message || "If this address has an eligible account, a sign-in code will be sent.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(false); }
  }
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      if (!sent) { await sendCode(); return; }
      const response = await fetch("/api/auth/email-code/verify", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Request failed.");
      if (sent && result.success) { window.location.assign(result.redirectUrl); return; }
      setMessage(result.message || "If this address has an eligible account, a sign-in code will be sent.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Please try again."); }
    finally { setBusy(false); }
  }
  return <main className="flex min-h-screen items-center justify-center bg-[#FCFAFF] px-5 py-12">
    <section className="w-full max-w-md rounded-3xl border border-purple-100 bg-white p-7 shadow-xl shadow-purple-500/5 sm:p-9">
      <h1 className="text-center text-2xl font-extrabold text-[#171326]">Sign in with email code</h1>
      <p className="mt-2 text-center text-sm text-[#777187]">We’ll email a one-time code to the address on your account.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <label className="block text-sm font-medium">Email address<input className="mt-1 w-full rounded-xl border border-purple-100 px-4 py-3" type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} disabled={sent}/></label>
        {sent && <label className="block text-sm font-medium">Six-digit code<input className="mt-1 w-full rounded-xl border border-purple-100 px-4 py-3 tracking-[0.4em]" type="text" inputMode="numeric" pattern="[0-9]{6}" autoComplete="one-time-code" maxLength={6} required value={code} onChange={e=>setCode(e.target.value.replace(/\D/g, "").slice(0,6))}/></label>}
        <button disabled={busy} className="w-full rounded-xl bg-[#7545ED] px-4 py-3 font-semibold text-white disabled:opacity-60">{busy ? "Please wait…" : sent ? "Verify code and sign in" : "Send sign-in code"}</button>
      </form>
      {message && <p aria-live="polite" className="mt-4 rounded-xl bg-purple-50 p-3 text-sm text-purple-900">{message}</p>}
      {sent && <div className="mt-4 flex justify-between text-sm"><button type="button" disabled={busy||cooldown>0} className="font-semibold text-[#7545ED] disabled:opacity-50" onClick={sendCode}>{cooldown?`Resend in ${cooldown}s`:"Resend code"}</button><button type="button" className="font-semibold text-[#7545ED]" onClick={()=>{setSent(false);setCode("");setMessage("");}}>Use a different email</button></div>}
      <p className="mt-6 text-center text-sm text-[#777187]"><Link className="font-semibold text-[#7545ED]" href="/login">Return to password sign-in</Link></p>
    </section>
  </main>;
}
