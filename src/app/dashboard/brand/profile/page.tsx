import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import SafeAvatar from "@/components/shared/SafeAvatar";
import PageHeader from "@/components/shared/PageHeader";

export const metadata = {
  title: "Brand Profile — Yinstatop Brand Dashboard",
};

export default async function BrandProfilePage() {
  const user = await getCurrentUser();

  const brandProfile = await prisma.brandProfile.findUnique({
    where: { userId: user?.id ?? "" },
  });

  if (!brandProfile) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Brand Profile" subtitle="Company details and public profile information." />
        <div className="max-w-md rounded-2xl border border-[var(--color-rule)] bg-white p-8 text-center">
          <p className="text-sm text-[var(--color-muted)]">Brand profile not found.</p>
          <Link
            href="/dashboard/brand/settings"
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent)]/10"
          >
            Go to Settings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Brand workspace" title="Brand Profile" subtitle="Company details and public profile information." />
      <div className="flex flex-col lg:flex-row lg:items-start gap-6 mb-8">
        <div className="flex-shrink-0">
          {brandProfile.avatarUrl ? (
            <SafeAvatar
              src={brandProfile.avatarUrl}
              alt={`${brandProfile.companyName} logo`}
              width={120}
              height={120}
              className="h-30 w-30 rounded-full object-cover border-4 border-white shadow-sm ring-2 ring-purple-100"
            />
          ) : (
            <div className="h-30 w-30 rounded-full bg-[var(--color-accent)] flex items-center justify-center text-3xl font-bold text-white border-4 border-white shadow-sm ring-2 ring-purple-100">
              {brandProfile.companyName?.charAt(0) || user?.name?.charAt(0) || "B"}
            </div>
          )}
        </div>
        <div className="flex-1">
          <h2 className="text-3xl font-extrabold tracking-tight text-[var(--color-ink)] mb-2">
            {brandProfile.companyName || user?.name || "Brand"}
          </h2>
          <p className="text-lg font-semibold text-[var(--color-accent)]">@{user?.email?.split("@")[0] || "brand"}</p>
          {brandProfile.industry && (
            <p className="text-sm text-[var(--color-muted)] mb-2">
              <span className="font-semibold text-[var(--color-ink)]">Industry:</span>{" "}
              {brandProfile.industry}
            </p>
          )}
          {brandProfile.website && (
            <p className="text-sm text-[var(--color-muted)] mb-4">
              <span className="font-semibold text-[var(--color-ink)]">Website:</span>{" "}
              <a href={brandProfile.website} target="_blank" rel="noopener noreferrer" className="text-[var(--color-accent)] hover:underline">
                {brandProfile.website}
              </a>
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <section className="rounded-2xl border border-[var(--color-rule)] bg-white p-6 shadow-sm mb-6">
            <h2 className="text-base font-bold text-[var(--color-ink)] mb-4">Company Information</h2>
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)]">Company Name</p>
                <p className="text-sm text-[var(--color-ink)]">{brandProfile.companyName || "Not set"}</p>
              </div>
              <div className="p-4 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)]">Industry</p>
                <p className="text-sm text-[var(--color-ink)]">{brandProfile.industry || "Not set"}</p>
              </div>
              <div className="p-4 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)]">Website</p>
                <p className="text-sm text-[var(--color-ink)]">{brandProfile.website || "Not set"}</p>
              </div>
              <div className="p-4 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)]">Email</p>
                <p className="text-sm text-[var(--color-ink)]">{user?.email || "Not set"}</p>
              </div>
              <div className="p-4 rounded-xl border border-[var(--color-rule)] bg-[var(--color-paper-2)]">
                <p className="text-xs font-semibold text-[var(--color-muted)]">Member Since</p>
                <p className="text-sm text-[var(--color-ink)]">
                  {new Date(brandProfile.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "long" })}
                </p>
              </div>
            </div>
          </section>
        </div>

        <div className="lg:col-span-1">
          <section className="rounded-2xl border border-[var(--color-rule)] bg-white p-6 shadow-sm sticky top-24">
            <h2 className="text-base font-bold text-[var(--color-ink)] mb-4">Actions</h2>
            <div className="space-y-3">
              <Link
                href="/dashboard/brand/settings"
                className="flex w-full items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-paper-2)]"
              >
                <span>Profile editing is not available yet</span>
              </Link>
              <Link
                href="/dashboard/brand/billing"
                className="flex w-full items-center gap-2 rounded-xl border border-[var(--color-rule)] bg-white px-4 py-3 text-sm font-semibold text-[var(--color-ink)] transition hover:bg-[var(--color-paper-2)]"
              >
                <span>Billing & Payments</span>
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
