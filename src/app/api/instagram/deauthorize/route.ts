import { NextRequest, NextResponse } from "next/server";
import { processInstagramDataDeletion } from "@/lib/instagram/data";
import { parseInstagramSignedRequest } from "@/lib/instagram/signed-request";
import { instagramConfig } from "@/lib/instagram/config";
import { PREVIEW_DATABASE_ERROR, verifyInstagramPreviewDatabase } from "@/lib/instagram/preview-database";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const payload = parseInstagramSignedRequest(form?.get("signed_request")?.toString(), instagramConfig().appSecret);
  if (!payload) return NextResponse.json({ error: "Invalid signed request" }, { status: 400 });
  if (!await verifyInstagramPreviewDatabase()) return NextResponse.json({ error: PREVIEW_DATABASE_ERROR }, { status: 503 });
  await processInstagramDataDeletion(payload.user_id!, payload.requestId!);
  return NextResponse.json({ success: true });
}
