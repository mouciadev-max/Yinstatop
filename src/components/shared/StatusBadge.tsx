import Badge from "@/components/shared/Badge";

type StatusBadgeProps = {
  status: string;
  className?: string;
};

const STATUS_VARIANTS: Record<string, "default" | "success" | "warning" | "error" | "muted" | "accent"> = {
  ACTIVE: "success",
  APPROVED: "success",
  COMPLETED: "success",
  PUBLISHED: "accent",
  ACCEPTED: "success",
  PENDING: "warning",
  IN_REVIEW: "warning",
  PAUSED: "muted",
  DRAFT: "muted",
  REJECTED: "error",
  CANCELLED: "error",
  DECLINED: "error",
};

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const normalized = status.trim().toUpperCase().replace(/[ -]+/g, "_");
  const label = status.toLowerCase().replace(/[_-]+/g, " ");

  return (
    <Badge
      variant={STATUS_VARIANTS[normalized] ?? "default"}
      size="sm"
      className={`capitalize ${className ?? ""}`}
    >
      {label}
    </Badge>
  );
}
