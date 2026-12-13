import type { ReactNode } from "react";

type ToastProps = {
  children: ReactNode;
  variant?: "success" | "error" | "info";
  className?: string;
};

const TONE = {
  success: "border-[var(--color-success)]/25 bg-[var(--color-success)]/10 text-[var(--color-success)]",
  error: "border-[var(--color-error)]/25 bg-[var(--color-error)]/10 text-[var(--color-error)]",
  info: "border-[var(--color-accent)]/25 bg-[var(--color-accent-soft)] text-[var(--color-accent-deep)]",
} as const;

export default function Toast({ children, variant = "info", className = "" }: ToastProps) {
  return (
    <div role={variant === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${TONE[variant]} ${className}`}>
      {children}
    </div>
  );
}
