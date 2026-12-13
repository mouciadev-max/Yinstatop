type LoadingSkeletonProps = {
  variant?: "line" | "card" | "table" | "chart";
  count?: number;
  className?: string;
};

export default function LoadingSkeleton({
  variant = "line",
  count = 1,
  className = "",
}: LoadingSkeletonProps) {
  if (variant === "table") {
    return (
      <div className={`overflow-hidden rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] ${className}`} aria-label="Loading table" role="status">
        <span className="sr-only">Loading</span>
        <div className="h-11 animate-pulse border-b border-[var(--color-rule)] bg-[var(--color-paper-2)] motion-reduce:animate-none" />
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="grid grid-cols-4 gap-4 border-b border-[var(--color-rule)] p-4 last:border-0">
            {Array.from({ length: 4 }).map((__, cell) => (
              <div key={cell} className="h-4 animate-pulse rounded bg-[var(--color-paper-3)] motion-reduce:animate-none" />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${className}`} role="status" aria-label="Loading cards">
        {Array.from({ length: count }).map((_, index) => (
          <div key={index} className="rounded-card border border-[var(--color-rule)] bg-[var(--color-paper)] p-5">
            <div className="mb-4 h-4 w-2/3 animate-pulse rounded bg-[var(--color-paper-3)] motion-reduce:animate-none" />
            <div className="mb-2 h-3 w-full animate-pulse rounded bg-[var(--color-paper-2)] motion-reduce:animate-none" />
            <div className="h-3 w-4/5 animate-pulse rounded bg-[var(--color-paper-2)] motion-reduce:animate-none" />
          </div>
        ))}
        <span className="sr-only">Loading</span>
      </div>
    );
  }

  const height = variant === "chart" ? "h-64" : "h-4";
  return (
    <div className={`animate-pulse rounded-lg bg-[var(--color-paper-3)] motion-reduce:animate-none ${height} ${className}`} role="status" aria-label="Loading content">
      <span className="sr-only">Loading</span>
    </div>
  );
}
