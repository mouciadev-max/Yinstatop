import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
export async function GET() {
  const user = await getCurrentUser(); if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 }); if (user.role !== "CREATOR") return NextResponse.json({ error: "Creator access required" }, { status: 403 });
  const account = await prisma.socialAccount.findFirst({ where: { creator: { userId: user.id }, platform: "INSTAGRAM" }, select: { instagramAccountId: true, username: true, accountType: true, profilePictureUrl: true, status: true, lastSuccessfulSyncAt: true } });
  return NextResponse.json({ account });
}
