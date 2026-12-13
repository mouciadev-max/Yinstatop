import type { ReactNode } from "react";

type FilterBarProps = {
  children: ReactNode;
  resultSummary?: ReactNode;
  actions?: ReactNode;
  className?: string;
};

export default function FilterBar({
  children,
  resultSummary,
  actions,
  className = "",
}: FilterBarProps) {
  return (
    <section className={`rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-4 shadow-sm sm:p-5 ${className}`} aria-label="Search and filters">
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {children}
      </div>
      {(resultSummary || actions) && (
        <div className="mt-4 flex flex-col gap-3 border-t border-[var(--color-rule)] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-xs text-[var(--color-muted)]">{resultSummary}</div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
    </section>
  );
}
