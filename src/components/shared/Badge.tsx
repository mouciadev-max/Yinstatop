interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "error" | "muted" | "accent";
  size?: "sm" | "md";
  className?: string;
}

const VARIANT_CLASSES: Record<string, string> = {
  default: "text-[var(--color-ink-2)] bg-[var(--color-paper-2)] border-[var(--color-rule)]",
  success: "text-[var(--color-success)] bg-[var(--color-success)]/10 border-[var(--color-success)]/30",
  warning: "text-[#b45309] bg-[#fef3c7] border-[#fcd34d]",
  error: "text-[var(--color-error)] bg-[var(--color-error)]/10 border-[var(--color-error)]/30",
  muted: "text-[var(--color-muted)] bg-[var(--color-paper-2)] border-[var(--color-rule)]",
  accent: "text-[var(--color-accent)] bg-[var(--color-accent-soft)] border-[var(--color-accent)]/30",
};

const SIZE_CLASSES: Record<string, string> = {
  sm: "text-[10px] px-2 py-0.5",
  md: "text-xs px-2.5 py-1",
};

export default function Badge({
  children,
  variant = "default",
  size = "md",
  className,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border font-semibold ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className ?? ""}`}
    >
      {children}
    </span>
  );
}
