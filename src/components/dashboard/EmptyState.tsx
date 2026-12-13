import Link from "next/link";
import { Inbox } from "lucide-react";
import SharedEmptyState from "@/components/shared/EmptyState";

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}

export default function EmptyState({ title, description, actionLabel, actionHref }: EmptyStateProps) {
  return (
    <SharedEmptyState
      icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
      title={title}
      description={description}
      action={actionLabel && actionHref ? (
        <Link href={actionHref} className="inline-flex h-10 items-center justify-center rounded-xl bg-[var(--color-accent)] px-4 text-sm font-semibold text-[var(--color-accent-ink)] transition-colors hover:bg-[var(--color-accent-deep)]">
          {actionLabel}
        </Link>
      ) : undefined}
    />
  );
}
