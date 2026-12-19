import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashState } from "@/lib/instagram/state";
import { getCurrentUser } from "@/lib/auth/session";
import { PREVIEW_DATABASE_ERROR, verifyInstagramPreviewDatabase } from "@/lib/instagram/preview-database";

export const runtime = "nodejs";
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to continue Instagram setup." }, { status: 401 });
  if (user.role !== "CREATOR") return NextResponse.json({ error: "Creator account required" }, { status: 403 });
  if (!await verifyInstagramPreviewDatabase()) return NextResponse.json({ error: PREVIEW_DATABASE_ERROR }, { status: 503 });
  const jar = await cookies();
  const flowSecret = jar.get("instagram_oauth_selection")?.value;
  if (!flowSecret) return NextResponse.json({ error: "Instagram account selection expired. Restart Connect Instagram from Creator Settings." }, { status: 401 });
  const accounts = await prisma.instagramOAuthPending.findMany({
    where: { flowId: hashState(flowSecret), boundUserId: user.id, selectedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { username: "asc" },
    select: { instagramAccountId: true, username: true, accountType: true, profilePictureUrl: true },
  });
  if (!accounts.length) return NextResponse.json({ error: "No authorized Instagram accounts were found. Restart Connect Instagram from Creator Settings." }, { status: 404 });
  return NextResponse.json({ accounts }, { headers: { "Cache-Control": "no-store" } });
}
