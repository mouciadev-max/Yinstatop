import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashState } from "@/lib/instagram/state";

export const runtime = "nodejs";
export async function GET() {
  const jar = await cookies();
  const flowSecret = jar.get("instagram_oauth_selection")?.value;
  if (!flowSecret) return NextResponse.json({ error: "Instagram account selection expired. Restart Connect Instagram from Creator Settings." }, { status: 401 });
  const accounts = await prisma.instagramOAuthPending.findMany({
    where: { flowId: hashState(flowSecret), expiresAt: { gt: new Date() } },
    orderBy: { username: "asc" },
    select: { instagramAccountId: true, username: true, accountType: true, profilePictureUrl: true },
  });
  if (!accounts.length) return NextResponse.json({ error: "No authorized Instagram accounts were found. Restart Connect Instagram from Creator Settings." }, { status: 404 });
  return NextResponse.json({ accounts });
}
