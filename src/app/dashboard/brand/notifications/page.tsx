"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import LoadingSkeleton from "@/components/shared/LoadingSkeleton";
import EmptyState from "@/components/shared/EmptyState";

interface Notification {
  id: string;
  type: string;
  title: string;
  content?: string | null;
  read: boolean;
  link?: string | null;
  createdAt: string;
}

const TYPE_LABELS: Record<string, string> = {
  NEW_APPLICATION: "New Application",
  NEW_MESSAGE: "New Message",
  INVITATION_RESPONSE: "Invitation Response",
  CAMPAIGN_UPDATE: "Campaign Update",
  DELIVERABLE_SUBMISSION: "Deliverable Submission",
  PAYMENT_UPDATE: "Payment Update",
  DEADLINE_REMINDER: "Deadline Reminder",
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/brand/notifications", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Unable to load notifications.");
      const data = await res.json();
      setNotifications(data.notifications ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchNotifications();
  }, [fetchNotifications]);

  const markAsRead = async (id: string) => {
    try {
      const res = await fetch(`/api/brand/notifications?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ read: true }),
      });
      if (!res.ok) throw new Error("Unable to mark as read.");
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to mark as read.");
    }
  };

  const markAllAsRead = async () => {
    for (const n of notifications) {
      if (!n.read) {
        await markAsRead(n.id);
      }
    }
  };

  if (loading) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Notifications" subtitle="Stay updated on campaign activity and creator interactions." />
        <LoadingSkeleton variant="table" count={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Brand workspace" title="Notifications" subtitle="Stay updated on campaign activity and creator interactions." />
        <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-error)]/10 p-8 text-center">
          <p className="font-semibold text-[var(--color-ink)]">{error}</p>
          <button
            onClick={() => void fetchNotifications()}
            className="mt-4 inline-flex items-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-4 py-2 text-xs font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent-soft)]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Brand workspace" title="Notifications" subtitle="Stay updated on campaign activity and creator interactions." action={unreadCount > 0 ? (
          <button
            onClick={markAllAsRead}
            className="inline-flex items-center gap-2 rounded-pill border border-[var(--color-rule)] bg-[var(--color-paper-2)] px-3 py-2 text-xs font-display font-semibold text-[var(--color-accent)] transition hover:bg-[var(--color-accent-soft)]"
          >
            <Bell className="w-3 h-3" />
            Mark all as read
          </button>
        ) : undefined} />

      {notifications.length === 0 ? (
        <EmptyState icon={<Bell className="h-6 w-6" aria-hidden="true" />} title="No notifications" description="Notifications about applications, messages, and campaigns will appear here." />
      ) : (
        <div className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] shadow-sm overflow-hidden">
          <div className="divide-y divide-[var(--color-rule)]">
            {notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => {
                  if (!n.read) markAsRead(n.id);
                  if (n.link) window.location.href = n.link;
                }}
                role={n.link ? "link" : undefined}
                tabIndex={n.link ? 0 : undefined}
                className={`p-4 cursor-pointer transition-colors hover:bg-[var(--color-paper-2)] ${
                  !n.read ? "bg-[var(--color-paper-2)] border-l-2 border-[var(--color-accent)]" : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[var(--color-paper-2)] flex items-center justify-center text-[var(--color-accent)] font-medium text-xs">
                      {TYPE_LABELS[n.type]?.charAt(0) || "N"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--color-ink)]">
                        {TYPE_LABELS[n.type] || n.type}
                      </p>
                      <p className="text-xs text-[var(--color-muted)]">{n.content || ""}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-[var(--color-muted)]">
                      {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                    {!n.read && (
                      <span className="ml-2 w-2 h-2 rounded-full bg-[var(--color-accent)]" />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
