import type { ReactNode } from "react";

type ChartContainerProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
};

export default function ChartContainer({ title, description, action, children, className = "" }: ChartContainerProps) {
  return (
    <section className={`min-w-0 rounded-2xl border border-[var(--color-rule)] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6 ${className}`} aria-label={title}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--color-ink)]">{title}</h2>
          {description && <p className="mt-1 text-xs leading-5 text-[var(--color-muted)]">{description}</p>}
        </div>
        {action}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
