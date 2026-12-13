import type { ReactNode } from "react";
import SharedStatCard from "@/components/shared/StatCard";

interface StatCardProps {
  title: string;
  value: string | number;
  label?: string;
  change?: string;
  changePositive?: boolean;
  icon: ReactNode;
}

export default function StatCard({ title, value, label, change, changePositive, icon }: StatCardProps) {
  const displayValue = typeof value === "number"
    ? new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value)
    : value;

  return (
    <SharedStatCard
      title={title}
      value={displayValue}
      label={label}
      change={change}
      changePositive={changePositive}
      icon={icon}
    />
  );
}
