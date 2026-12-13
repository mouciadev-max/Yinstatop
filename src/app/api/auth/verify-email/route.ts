import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/auth/session";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { applicationRedirect, applicationOrigin } from "@/lib/app-origin";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return NextResponse.redirect(applicationRedirect("/signup?email=verification_invalid", request.url));
  const page = new URL("/verify-email", applicationOrigin(request.url));
  page.searchParams.set("token", token);
  return NextResponse.redirect(page);
}

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const form = await request.formData().catch(() => null);
  const token = form?.get("token")?.toString();
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return NextResponse.redirect(applicationRedirect("/signup?email=verification_invalid", request.url));
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const existing = await prisma.emailVerification.findUnique({ where: { id: tokenHash }, include: { user: true } });
  if (!existing || existing.expiresAt <= new Date() || !existing.user.mustVerifyEmail) return NextResponse.redirect(applicationRedirect("/signup?email=verification_invalid", request.url));

  let hasVerificationStateTable = false;
  try {
    const rows = await prisma.$queryRaw<Array<{ available: boolean }>>`SELECT to_regclass('public."EmailVerificationState"') IS NOT NULL AS available`;
    hasVerificationStateTable = Boolean(rows[0]?.available);
  } catch { /* Keep the existing verification link compatible with pre-migration databases. */ }

  try {
    const user = await prisma.$transaction(async (tx) => {
      const claimed = await tx.emailVerification.deleteMany({ where: { id: tokenHash, expiresAt: { gt: new Date() } } });
      if (claimed.count !== 1) throw new Error("VERIFICATION_ALREADY_USED");
      const verifiedAt = new Date();
      const verifiedUser = await tx.user.update({ where: { id: existing.userId }, data: { mustVerifyEmail: false } });
      if (hasVerificationStateTable) await tx.emailVerificationState.upsert({
        where: { userId: existing.userId },
        create: { id: randomUUID(), userId: existing.userId, verifiedAt },
        update: { verifiedAt },
      });
      return verifiedUser;
    });
    await createSession(user);
    const destination = user.role === "BRAND" ? "/dashboard/brand?email=verified" : "/dashboard/creator/onboarding?email=verified";
    const response = NextResponse.redirect(applicationRedirect(destination, request.url));
    response.cookies.delete("instagram_signup_pending");
    return response;
  } catch {
    return NextResponse.redirect(applicationRedirect("/signup?email=verification_error", request.url));
  }
}
