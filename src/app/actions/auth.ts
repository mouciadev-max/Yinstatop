"use server";

import { cookies, headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  normalizeEmail,
  isValidEmail,
  validatePassword,
  validateRole,
  getSafeCallbackUrl,
} from "@/lib/auth/validation";
import { createSession, destroySession, getCurrentUser } from "@/lib/auth/session";
import type { Role } from "@prisma/client";
import { logAuthActionFailure } from "@/lib/auth/diagnostics";
import { normalizeManualInstagramUrl } from "@/lib/instagram/manual-profile";
import { configuredApplicationOrigin } from "@/lib/app-origin";
import { hasEmailDeliveryConfiguration, sendEmailVerification } from "@/lib/auth/email";
import { consumeOtpRateLimit, requestIp } from "@/lib/auth/email-otp";
import { createSignupVerification, SIGNUP_VERIFICATION_COOLDOWN_MS } from "@/lib/auth/signup-verification";

export interface AuthActionResult {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  redirectUrl?: string;
  code?: "UNAVAILABLE" | "EMAIL_VERIFICATION_REQUIRED";
}

const duplicateEmail = { success: false, error: "An account with this email already exists.", fieldErrors: { email: "An account with this email already exists." } };
const registrationUnavailable: AuthActionResult = { success: false, code: "UNAVAILABLE", error: "Registration is temporarily unavailable. Please try again." };

export async function signupAction(
  formData: FormData | Record<string, unknown>
): Promise<AuthActionResult> {
  const getField = (key: string): string => {
    if (formData instanceof FormData) {
      const val = formData.get(key);
      return typeof val === "string" ? val : "";
    }
    const val = formData[key];
    return typeof val === "string" ? val : "";
  };

  const name = getField("name").trim();
  const rawEmail = getField("email");
  const password = getField("password");
  const confirmPassword = getField("confirmPassword");
  const rawRole = getField("role");
  const profileInfo = getField("profileInfo").trim();
  const callbackUrl = getField("callbackUrl");

  const fieldErrors: Record<string, string> = {};

  // 1. Validate name
  if (!name || name.length < 2) {
    fieldErrors.name = "Full name must be at least 2 characters long.";
  }

  // 2. Validate and normalize email
  const email = normalizeEmail(rawEmail);
  if (!isValidEmail(email)) {
    fieldErrors.email = "Please provide a valid email address.";
  }

  // 3. Validate password
  const passwordCheck = validatePassword(password);
  if (!passwordCheck.valid) {
    fieldErrors.password = passwordCheck.message || "Invalid password.";
  }

  // 4. Validate confirm password if provided
  if (confirmPassword !== password) {
    fieldErrors.confirmPassword = "Passwords do not match.";
  }

  // 5. Validate role strictly
  const role: Role | null = validateRole(rawRole);
  if (!role) {
    fieldErrors.role = "Please select a valid account type (Brand or Creator).";
  }

  const hasInstagramProfileInput = role === "CREATOR" && (profileInfo.startsWith("@") || /instagram\.com/i.test(profileInfo));
  const manualInstagramUrl = hasInstagramProfileInput
    ? normalizeManualInstagramUrl(profileInfo)
    : "";
  if (hasInstagramProfileInput && manualInstagramUrl === null) {
    fieldErrors.profileInfo = "Enter a valid Instagram profile link or @username. This link will remain unverified until you connect Instagram.";
  }

  if (!role || Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      error: "Please correct the errors in the form.",
      fieldErrors,
    };
  }

  // 6. Check email uniqueness in database
  let existingUser: { id: string } | null;
  try {
    existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
  } catch (error) {
    logAuthActionFailure("signup", "account_lookup", error);
    return registrationUnavailable;
  }

  if (existingUser) return duplicateEmail;
  const requireEmail = process.env.VERCEL === "1" || process.env.SIGNUP_EMAIL_VERIFICATION_REQUIRED === "1";
  let phase = "configuration";
  try {
    if (!process.env.AUTH_SECRET || (requireEmail && (!configuredApplicationOrigin() || !hasEmailDeliveryConfiguration()))) {
      throw new Error("Registration configuration is incomplete");
    }
    if (requireEmail) {
      phase = "rate_limit";
      if (!await consumeOtpRateLimit("signup-ip", requestIp(await headers()), 20)) {
        return { success: false, error: "Too many signup requests. Please try again later." };
      }
    }
    // Normal signup must never attach a legacy Instagram pending identity.
    (await cookies()).delete("instagram_signup_pending");

    phase = "password_hash";
    const passwordHash = await hashPassword(password);
    const verification = requireEmail ? createSignupVerification() : null;
    phase = "account_creation";
    // Prisma persists the user, profile and optional email challenge atomically in one nested write.
    const user = await prisma.user.create({
      data: {
        name, email, passwordHash, role,
        mustVerifyEmail: Boolean(verification),
        ...(role === "BRAND" ? {
          brandProfile: { create: {
            companyName: name,
            ...(profileInfo.includes("://") || profileInfo.startsWith("www.")
              ? { website: profileInfo.startsWith("www.") ? `https://${profileInfo}` : profileInfo }
              : profileInfo ? { industry: profileInfo } : {}),
          } },
        } : {
          creatorProfile: { create: {
            displayName: name,
            ...(manualInstagramUrl ? { instagramUrl: manualInstagramUrl } : profileInfo ? { niche: profileInfo } : {}),
          } },
        }),
        ...(verification ? { emailVerification: { create: verification.record } } : {}),
      },
      select: { id: true, email: true, role: true },
    });

    if (verification) {
      try {
        await sendEmailVerification(email, verification.token);
        return { success: true, redirectUrl: "/verify-email?status=sent" };
      } catch (error) {
        logAuthActionFailure("signup", "delivery", error);
        return { success: true, redirectUrl: "/verify-email?status=retry" };
      }
    }
    phase = "session_creation";
    await createSession(user);

    const safeCallbackUrl = getSafeCallbackUrl(callbackUrl, user.role);
    const redirectUrl = user.role === "CREATOR"
      ? callbackUrl.trim()
        ? `/dashboard/creator/onboarding?next=${encodeURIComponent(safeCallbackUrl)}`
        : "/dashboard/creator/onboarding"
      : safeCallbackUrl;

    return {
      success: true,
      redirectUrl,
    };
  } catch (error: unknown) {
    if (phase === "account_creation" && error && typeof error === "object" && "code" in error && error.code === "P2002") return duplicateEmail;
    logAuthActionFailure("signup", phase, error);
    return registrationUnavailable;
  }
}

export async function resendSignupVerification(formData: FormData): Promise<AuthActionResult> {
  const email = normalizeEmail(String(formData.get("email") ?? ""));
  const password = String(formData.get("password") ?? "");
  const response = { success: true };
  if (!isValidEmail(email) || !validatePassword(password).valid) return response;

  let phase = "configuration";
  try {
    if (!configuredApplicationOrigin() || !hasEmailDeliveryConfiguration()) return registrationUnavailable;
    phase = "rate_limit";
    const [emailAllowed, ipAllowed] = await Promise.all([
      consumeOtpRateLimit("signup-resend-email", email, 5),
      consumeOtpRateLimit("signup-resend-ip", requestIp(await headers()), 20),
    ]);
    if (!emailAllowed || !ipAllowed) return response;
    phase = "account_lookup";
    const user = await prisma.user.findUnique({ where: { email }, select: { passwordHash: true, mustVerifyEmail: true, emailVerification: { select: { id: true } } } });
    if (!user?.mustVerifyEmail || !user.emailVerification || !await verifyPassword(password, user.passwordHash)) return response;

    // Match the challenge already read. Concurrent resends and verifications have one winner.
    phase = "challenge_rotation";
    const now = new Date();
    const verification = createSignupVerification(now);
    const replaced = await prisma.emailVerification.updateMany({
      where: { id: user.emailVerification.id, createdAt: { lte: new Date(now.getTime() - SIGNUP_VERIFICATION_COOLDOWN_MS) } },
      data: verification.record,
    });
    if (replaced.count === 1) {
      phase = "delivery";
      await sendEmailVerification(email, verification.token);
    }
    return response;
  } catch (error) {
    logAuthActionFailure("signup_resend", phase, error);
    return phase === "delivery" ? response : registrationUnavailable;
  }
}

export async function loginAction(
  formData: FormData | Record<string, unknown>
): Promise<AuthActionResult> {
  const getField = (key: string): string => {
    if (formData instanceof FormData) {
      const val = formData.get(key);
      return typeof val === "string" ? val : "";
    }
    const val = formData[key];
    return typeof val === "string" ? val : "";
  };

  const rawEmail = getField("email");
  const password = getField("password");
  const rawRole = getField("role");
  const callbackUrl = getField("callbackUrl");

  const email = normalizeEmail(rawEmail);

  // Role is optional at sign-in. The account's stored role determines its dashboard.
  const role: Role | null = rawRole ? validateRole(rawRole) : null;
  if (rawRole && !role) {
    return {
      success: false,
      error: "Please select a valid account type (Creator or Brand).",
    };
  }

  if (!isValidEmail(email) || !validatePassword(password).valid) {
    return {
      success: false,
      error: "Invalid email or password.",
    };
  }

  let phase = "account_lookup";
  try {
    // Verify credentials securely (generic error to prevent account enumeration).
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || (role && user.role !== role)) {
      return { success: false, error: "Invalid email or password." };
    }

    phase = "password_verification";
    const isPasswordValid = await verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      return { success: false, error: "Invalid email or password." };
    }
    if (user.mustVerifyEmail) return { success: false, code: "EMAIL_VERIFICATION_REQUIRED", error: "Verify your email using the link we sent before signing in." };

    // Establish the session and choose the destination from the stored account role.
    phase = "session_creation";
    await createSession({ id: user.id, email: user.email, role: user.role });
    return {
      success: true,
      redirectUrl: getSafeCallbackUrl(callbackUrl, user.role),
    };
  } catch (error) {
    logAuthActionFailure("login", phase, error);
    return {
      success: false,
      code: "UNAVAILABLE",
      error: "Sign-in is temporarily unavailable. Please try again.",
    };
  }
}

export async function logoutAction(): Promise<{ success: boolean }> {
  await destroySession();
  return { success: true };
}

export async function getSessionUser() {
  const user = await getCurrentUser();
  if (!user) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}
