import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import crypto from "crypto";
import { shouldUseSecureCookies } from "./cookie-security";

export { shouldUseSecureCookies } from "./cookie-security";
export const SESSION_COOKIE_NAME = "yinstatop_session";
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

export interface SessionPayload {
  sessionToken: string;
  userId: string;
  email: string;
  role: Role;
}

function getAuthSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET environment variable is missing.");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Signs a JWT with the session information.
 */
export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const secretKey = getAuthSecretKey();
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey);
}

/**
 * Verifies a JWT token and returns its decoded payload.
 * Compatible with Edge and Node.js runtimes.
 */
export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const secretKey = getAuthSecretKey();
    const { payload } = await jwtVerify(token, secretKey);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

/**
 * Creates a persistent database session and sets an HTTP-only secure cookie.
 */
export async function createSession(user: {
  id: string;
  email: string;
  role: Role;
}): Promise<void> {
  const sessionToken = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);

  // Store session in PostgreSQL
  await prisma.session.create({
    data: {
      sessionToken,
      userId: user.id,
      expiresAt,
    },
  });

  // Sign JWT containing the session reference
  const jwt = await signSessionToken({
    sessionToken,
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  // Set secure HTTP-only cookie
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, jwt, {
    httpOnly: true,
    secure: shouldUseSecureCookies(),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

/**
 * Invalidates the current session in PostgreSQL and clears the session cookie.
 */
export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const tokenCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (tokenCookie) {
    try {
      const payload = await verifySessionToken(tokenCookie);
      if (payload?.sessionToken) {
        await prisma.session
          .delete({
            where: { sessionToken: payload.sessionToken },
          })
          .catch(() => {});
      }
    } catch {
      // Ignore errors during deletion
    }
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Server-side helper to fetch the authenticated user from the database.
 * Validates both the cryptographically signed cookie and the PostgreSQL session.
 */
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload || !payload.sessionToken) return null;

  try {
    const session = await prisma.session.findUnique({
      where: { sessionToken: payload.sessionToken },
      include: {
        user: {
          include: {
            creatorProfile: true,
            brandProfile: true,
          },
        },
      },
    });

    if (!session || session.expiresAt < new Date()) {
      // Session expired or revoked
      cookieStore.delete(SESSION_COOKIE_NAME);
      return null;
    }

    return session.user;
  } catch {
    return null;
  }
}
