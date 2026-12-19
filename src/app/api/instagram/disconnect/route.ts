import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { eraseInstagramCreatorData } from "@/lib/instagram/data";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { NextRequest } from "next/server";
import { PREVIEW_DATABASE_ERROR, verifyInstagramPreviewDatabase } from "@/lib/instagram/preview-database";
export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "CREATOR") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!await verifyInstagramPreviewDatabase()) return NextResponse.json({ error: PREVIEW_DATABASE_ERROR }, { status: 503 });
  const creator = await prisma.creatorProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
  if (!creator) return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });
  await eraseInstagramCreatorData(creator.id);
  return NextResponse.json({ success: true });
}
