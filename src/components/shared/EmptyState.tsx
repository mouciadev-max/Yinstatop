interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export default function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center bg-[var(--color-paper-2)] px-6 py-12 text-center rounded-xl border-2 border-dashed border-[var(--color-rule)] ${className ?? ""}`}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-accent-soft)] mb-4">
        <div className="w-8 h-8 text-[var(--color-accent)]">{icon}</div>
      </div>
      <h3 className="text-sm font-semibold text-[var(--color-ink)] mb-1">{title}</h3>
      {description && (
        <p className="text-xs text-[var(--color-muted)] max-w-xs mb-6">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
