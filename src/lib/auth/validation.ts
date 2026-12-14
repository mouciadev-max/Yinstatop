import type { Role } from "@prisma/client";

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  // RFC 5322 standard-compliant email regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export function validatePassword(password: string): {
  valid: boolean;
  message?: string;
} {
  if (!password || typeof password !== "string") {
    return { valid: false, message: "Password is required." };
  }
  if (password.length < 8) {
    return {
      valid: false,
      message: "Password must be at least 8 characters long.",
    };
  }
  if (password.length > 128) {
    return {
      valid: false,
      message: "Password cannot exceed 128 characters.",
    };
  }
  return { valid: true };
}

export function validateRole(roleInput: unknown): Role | null {
  if (typeof roleInput !== "string") return null;
  const upper = roleInput.toUpperCase();
  if (upper === "BRAND" || upper === "CREATOR") {
    return upper as Role;
  }
  return null;
}

/**
 * Validates and sanitizes a callback URL to prevent open redirects and role conflicts.
 */
export function getSafeCallbackUrl(
  rawUrl: string | null | undefined,
  userRole: Role
): string {
  const defaultDashboard =
    userRole === "BRAND" ? "/dashboard/brand" : "/dashboard/creator";

  if (!rawUrl || typeof rawUrl !== "string") {
    return defaultDashboard;
  }

  const trimmed = rawUrl.trim();

  // Accept only same-origin path references. Reject browser/parser edge cases
  // (backslashes, control characters, protocol-relative and absolute URLs).
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(trimmed)) {
    return defaultDashboard;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed, "https://yinstatop.invalid");
  } catch {
    return defaultDashboard;
  }
  if (parsed.origin !== "https://yinstatop.invalid") return defaultDashboard;

  // Prevent redirect loops back to login/signup or generic root
  if (trimmed === "/login" || trimmed === "/signup" || trimmed === "/") {
    return defaultDashboard;
  }

  // Enforce role compatibility on dashboard routes
  if ((parsed.pathname === "/dashboard/creator" || parsed.pathname.startsWith("/dashboard/creator/")) && userRole !== "CREATOR") {
    if (parsed.pathname === "/dashboard/creator/rankings") return "/dashboard/brand/rankings";
    if (parsed.pathname === "/dashboard/creator/discover-campaigns" || /^\/dashboard\/creator\/campaigns\/[^/]+(?:\/apply)?$/.test(parsed.pathname)) {
      return "/dashboard/brand/campaigns";
    }
    return "/dashboard/brand";
  }

  if ((parsed.pathname === "/dashboard/brand" || parsed.pathname.startsWith("/dashboard/brand/")) && userRole !== "BRAND") {
    return "/dashboard/creator";
  }

  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}
