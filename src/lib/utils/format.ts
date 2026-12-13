/**
 * YINSTATOP — SHARED FORMATTING UTILITIES
 *
 * Single source of truth for all data formatting across the platform.
 * Indian Rupees (INR) is the default currency throughout the product.
 */

// ── Currency (INR) ──────────────────────────────────────────────────────

export const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatINR(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "₹0";
  if (num < 0) return "₹0";
  return INR_FORMATTER.format(num);
}

export function formatINRRange(
  min: number | string | null | undefined,
  max: number | string | null | undefined,
): string {
  const minNum = Number(min ?? 0);
  const maxNum = Number(max ?? 0);
  if (!Number.isFinite(minNum) && !Number.isFinite(maxNum)) return "₹0";
  if (!Number.isFinite(minNum)) return formatINR(maxNum);
  if (!Number.isFinite(maxNum)) return formatINR(minNum);
  return `${formatINR(minNum)} – ${formatINR(maxNum)}`;
}

// ── Number formatting ───────────────────────────────────────────────────

export const COMPACT_NUMBER_FORMATTER = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatFollowers(count: number | string | null | undefined): string {
  const num = Number(count ?? 0);
  if (!Number.isFinite(num)) return "—";
  if (num === 0) return "0";
  return COMPACT_NUMBER_FORMATTER.format(num);
}

export function formatNumber(count: number | string | null | undefined): string {
  const num = Number(count ?? 0);
  if (!Number.isFinite(num)) return "0";
  return new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(num);
}

// ── Percentage formatting ───────────────────────────────────────────────

export function formatPercentage(
  value: number | string | null | undefined,
  opts: { decimals?: number; showPlus?: boolean } = {},
): string {
  const { decimals = 1, showPlus = false } = opts;
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "—";
  const sign = showPlus && num > 0 ? "+" : "";
  return `${sign}${num.toFixed(decimals)}%`;
}

// ── Growth formatting ───────────────────────────────────────────────────

export function formatGrowth(
  value: number | string | null | undefined,
  opts: { decimals?: number } = {},
): string {
  const { decimals = 1 } = opts;
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "—";
  const sign = num > 0 ? "+" : num < 0 ? "−" : "";
  const abs = Math.abs(num);
  return `${sign}${abs.toFixed(decimals)}%`;
}

// ── Date formatting ─────────────────────────────────────────────────────

export function formatDate(
  value: string | Date | null | undefined,
  opts: { short?: boolean } = {},
): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (!date || isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: opts.short ? "short" : "long",
    day: "numeric",
  });
}

// ── Validation helpers ──────────────────────────────────────────────────

export interface BudgetRangeValidation {
  min: number | null;
  max: number | null;
  valid: boolean;
  message: string;
}

export function validateBudgetRange(
  min: string | number | null | undefined,
  max: string | number | null | undefined,
): BudgetRangeValidation {
  const minNum = Number(min ?? 0);
  const maxNum = Number(max ?? 0);

  if (!minNum || minNum <= 0) {
    return { min: null, max: null, valid: false, message: "Minimum budget must be a positive number." };
  }

  if (!maxNum || maxNum <= 0) {
    return { min: minNum, max: null, valid: false, message: "Maximum budget must be a positive number." };
  }

  if (minNum > maxNum) {
    return { min: minNum, max: maxNum, valid: false, message: "Minimum budget cannot exceed maximum budget." };
  }

  return { min: minNum, max: maxNum, valid: true, message: "" };
}
