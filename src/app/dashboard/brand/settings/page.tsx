"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";

export default function SettingsPage() {
  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Brand workspace" title="Settings" subtitle="Manage your account and workspace preferences." />
      <div className="max-w-3xl space-y-6">
        <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm mb-6">
          <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Account Settings</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-[var(--color-paper-2)]">
              <div>
                <p className="text-sm font-semibold text-[var(--color-ink)]">Change Password</p>
                <p className="text-xs text-[var(--color-muted)]">Update your account password</p>
              </div>
              <span className="text-xs text-[var(--color-muted)]">Managed by account security</span>
            </div>
            <div className="flex items-center justify-between p-4 bg-[var(--color-paper-2)]">
              <div>
                <p className="text-sm font-semibold text-[var(--color-ink)]">Notification Preferences</p>
                <p className="text-xs text-[var(--color-muted)]">Manage email and push notifications</p>
              </div>
              <Link href="/dashboard/brand/notifications" className="text-xs font-display font-semibold text-[var(--color-accent)] hover:underline">View</Link>
            </div>
            <div className="flex items-center justify-between p-4 bg-[var(--color-paper-2)]">
              <div>
                <p className="text-sm font-semibold text-[var(--color-ink)]">Connected Social Accounts</p>
                <p className="text-xs text-[var(--color-muted)]">Connect Instagram, YouTube, TikTok</p>
              </div>
              <Link href="/dashboard/brand/profile" className="text-xs font-display font-semibold text-[var(--color-accent)] hover:underline">Edit profile</Link>
            </div>
          </div>
        </section>

        <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm mb-6">
          <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Billing Preferences</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 bg-[var(--color-paper-2)]">
              <div>
                <p className="text-sm font-semibold text-[var(--color-ink)]">Payment Methods</p>
                <p className="text-xs text-[var(--color-muted)]">Manage credit cards and billing</p>
              </div>
              <Link
                href="/dashboard/brand/billing"
                className="text-xs font-display font-semibold text-[var(--color-accent)] hover:underline"
              >
                Manage
              </Link>
            </div>
            <div className="flex items-center justify-between p-4 bg-[var(--color-paper-2)]">
              <div>
                <p className="text-sm font-semibold text-[var(--color-ink)]">Invoices</p>
                <p className="text-xs text-[var(--color-muted)]">View and download invoices</p>
              </div>
              <Link
                href="/dashboard/brand/billing"
                className="text-xs font-display font-semibold text-[var(--color-accent)] hover:underline"
              >
                View
              </Link>
            </div>
          </div>
        </section>

        <section className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-6 shadow-sm">
          <h2 className="text-base font-display font-bold text-[var(--color-ink)] mb-4">Danger Zone</h2>
          <div className="space-y-4">
            <div className="flex w-full items-center justify-between p-4 bg-[var(--color-paper-2)] text-sm font-semibold text-[var(--color-muted)]" aria-disabled="true" title="Contact support to request account deletion.">
              <span>Delete Account</span>
              <span className="text-xs">Contact support</span>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-8 flex justify-center">
        <Link
          href="/dashboard/brand"
          className="inline-flex items-center gap-2 text-sm font-display font-semibold text-[var(--color-accent)] hover:underline"
        >
          Back to Dashboard
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
}
