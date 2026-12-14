interface PageHeaderProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  action?: React.ReactNode;
  breadcrumbs?: React.ReactNode;
  className?: string;
}

export default function PageHeader({
  title,
  eyebrow,
  subtitle,
  action,
  breadcrumbs,
  className,
}: PageHeaderProps) {
  return (
    <header className={`mb-7 flex flex-col gap-4 border-b border-[var(--color-rule)] pb-5 sm:flex-row sm:items-end sm:justify-between ${className ?? ""}`}>
      <div className="space-y-1">
        {eyebrow && <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-muted)]">{eyebrow}</p>}
        {breadcrumbs && (
          <div className="flex items-center gap-2 text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">
            {breadcrumbs}
          </div>
        )}
        <h1 className="text-2xl font-display font-semibold tracking-[-0.035em] text-[var(--color-ink)] sm:text-3xl">
          {title}
        </h1>
        {subtitle && <p className="max-w-2xl text-sm leading-6 text-[var(--color-muted)]">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </header>
  );
}
