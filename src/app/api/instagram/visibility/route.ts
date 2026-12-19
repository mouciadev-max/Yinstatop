import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { PREVIEW_DATABASE_ERROR, verifyInstagramPreviewDatabase } from "@/lib/instagram/preview-database";

export async function PATCH(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "CREATOR") return NextResponse.json({ error: "Creator access required" }, { status: 403 });
  if (!await verifyInstagramPreviewDatabase()) return NextResponse.json({ error: PREVIEW_DATABASE_ERROR }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (typeof body?.shareInsightsWithBrands !== "boolean") return NextResponse.json({ error: "shareInsightsWithBrands must be boolean" }, { status: 400 });
  const result = await prisma.socialAccount.updateMany({ where: { creator: { userId: user.id }, platform: "INSTAGRAM" }, data: { shareInsightsWithBrands: body.shareInsightsWithBrands } });
  if (!result.count) return NextResponse.json({ error: "Instagram is not connected" }, { status: 404 });
  return NextResponse.json({ success: true, shareInsightsWithBrands: body.shareInsightsWithBrands });
}
