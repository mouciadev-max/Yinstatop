"use server";

import { cookies } from "next/headers";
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
import { Role } from "@prisma/client";
import { logAuthActionFailure } from "@/lib/auth/diagnostics";
import { normalizeManualInstagramUrl } from "@/lib/instagram/manual-profile";

export interface AuthActionResult {
  success: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  redirectUrl?: string;
}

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

  if (Object.keys(fieldErrors).length > 0) {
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
    return { success: false, error: "Registration is temporarily unavailable. Please try again." };
  }

  if (existingUser) {
    return {
      success: false,
      error: "An account with this email already exists.",
      fieldErrors: {
        email: "An account with this email already exists.",
      },
    };
  }

  const signupCookies = await cookies();
  // A legacy pre-account-linking flow may have left this cookie in the browser.
  // It must not attach social identity during ordinary Yinstatop registration.
  signupCookies.delete("instagram_signup_pending");

  // 7. Hash password using Argon2id
  const passwordHash = await hashPassword(password);

  // 8. Create User and Profile inside a Prisma transaction
  try {
    const user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          role: role!,
        },
      });

      if (role === "BRAND") {
        await tx.brandProfile.create({
          data: {
            userId: newUser.id,
            companyName: name,
            ...(profileInfo.includes("://") || profileInfo.startsWith("www.")
              ? { website: profileInfo.startsWith("www.") ? `https://${profileInfo}` : profileInfo }
              : profileInfo ? { industry: profileInfo } : {}),
          },
        });
      } else {
        await tx.creatorProfile.create({
          data: {
            userId: newUser.id,
            displayName: name,
            ...(manualInstagramUrl
              ? { instagramUrl: manualInstagramUrl }
              : profileInfo ? { niche: profileInfo } : {}),
          },
        });
      }

      return newUser;
    });

    // 9. Establish authenticated session
    await createSession({
      id: user.id,
      email: user.email,
      role: user.role,
    });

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
    logAuthActionFailure("signup", "account_creation_or_session", error);
    return {
      success: false,
      error: "An error occurred while creating your account. Please try again.",
    };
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

  if (!email || !password) {
    return {
      success: false,
      error: "Please enter both your email and password.",
    };
  }

  try {
    // Verify credentials securely (generic error to prevent account enumeration).
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || (role && user.role !== role)) {
      return { success: false, error: "Invalid email or password." };
    }

    const isPasswordValid = await verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      return { success: false, error: "Invalid email or password." };
    }
    if (user.mustVerifyEmail) return { success: false, error: "Verify your email using the link we sent before signing in." };

    // Establish the session and choose the destination from the stored account role.
    await createSession({ id: user.id, email: user.email, role: user.role });
    return {
      success: true,
      redirectUrl: getSafeCallbackUrl(callbackUrl, user.role),
    };
  } catch (error) {
    logAuthActionFailure("login", "account_lookup_password_or_session", error);
    return {
      success: false,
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
