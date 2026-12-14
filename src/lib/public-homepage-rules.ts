import type { Role } from "@prisma/client";
import { getSafeCallbackUrl } from "./auth/validation";

export const PUBLIC_HOME_PREVIEW_LIMIT = 4;

export function homepageLink(path: string, role: Role | null) {
  return role ? getSafeCallbackUrl(path, role) : `/login?${new URLSearchParams({ callbackUrl: path })}`;
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function publicCampaignBudget(min: number | null, max: number | null) {
  if (min !== null && max !== null) {
    if (min > max) return "Budget unavailable";
    return min === max ? inr.format(min) : `${inr.format(min)}–${inr.format(max)}`;
  }
  if (min !== null) return `From ${inr.format(min)}`;
  if (max !== null) return `Up to ${inr.format(max)}`;
  return "Budget not listed";
}
