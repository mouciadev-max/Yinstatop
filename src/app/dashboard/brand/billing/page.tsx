"use client";

import Link from "next/link";
import { CreditCard, Clock, FileText, ShieldCheck } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";

export default function BillingPage() {
  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Brand workspace" title="Billing & Payments" subtitle="Review recorded campaign budgets, creator payments, and invoices." action={<Link href="/dashboard/brand/campaigns/create" className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-ink)]"><CreditCard className="h-4 w-4" />Create Campaign</Link>} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm mb-6">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Account Balance</h2>
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs font-display font-semibold text-[var(--color-muted)]">Available Balance</p>
                <p className="text-3xl font-display font-extrabold text-[var(--color-ink)]">—</p>
                <p className="mt-1 text-xs text-[var(--color-muted)]">No balance data is available yet.</p>
              </div>
              <div className="flex items-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-1.5">
                <span className="text-xs font-display font-semibold text-[var(--color-accent)]">—</span>
                <span className="text-xs text-[var(--color-muted)]">pending</span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-display font-semibold text-[var(--color-muted)]">Total Spent</p>
                <p className="text-2xl font-display font-extrabold text-[var(--color-ink)]">—</p>
              </div>
              <div className="p-4 border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-display font-semibold text-[var(--color-muted)]">Total Earned (Creator Payouts)</p>
                <p className="text-2xl font-display font-extrabold text-[var(--color-ink)]">—</p>
              </div>
            </div>
          </section>

          <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Transaction History</h2>
            <EmptyState icon={<Clock className="h-6 w-6" aria-hidden="true" />} title="Payment history is unavailable" description="Transaction records are not connected to this page yet." />
          </section>
        </div>

        <div className="lg:col-span-1">
          <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm sticky top-24">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Quick Actions</h2>
            <div className="space-y-3">
              <div className="flex w-full items-center gap-2 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-3 text-sm font-display font-semibold text-[var(--color-muted)]" aria-disabled="true" title="Payment top-ups are not available yet">
                <CreditCard className="w-4 h-4 text-[var(--color-accent)]" />
                Add Funds · unavailable
              </div>
              <div className="flex w-full items-center gap-2 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-3 text-sm font-display font-semibold text-[var(--color-muted)]" aria-disabled="true">
                <FileText className="w-4 h-4 text-[var(--color-accent)]" />
                Invoices · unavailable
              </div>
              <div className="flex w-full items-center gap-2 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-3 text-sm font-display font-semibold text-[var(--color-muted)]" aria-disabled="true">
                <ShieldCheck className="w-4 h-4 text-[var(--color-accent)]" />
                Creator payouts · unavailable
              </div>
            </div>
          </section>

          <section className="mt-6 rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm">
            <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Payment Methods</h2>
            <div className="bg-[var(--color-paper-2)] p-4 text-center">
              <p className="text-sm text-[var(--color-muted)]">Payment methods are not connected to this workspace yet.</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
