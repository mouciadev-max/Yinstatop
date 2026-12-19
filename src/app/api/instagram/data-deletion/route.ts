import { NextRequest, NextResponse } from "next/server";
import { processInstagramDataDeletion } from "@/lib/instagram/data";
import { parseInstagramSignedRequest } from "@/lib/instagram/signed-request";
import { instagramConfig } from "@/lib/instagram/config";
import { applicationOrigin } from "@/lib/app-origin";
import { PREVIEW_DATABASE_ERROR, verifyInstagramPreviewDatabase } from "@/lib/instagram/preview-database";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const payload = parseInstagramSignedRequest(form?.get("signed_request")?.toString(), instagramConfig().appSecret);
  if (!payload) return NextResponse.json({ error: "Invalid signed request" }, { status: 400 });
  if (!await verifyInstagramPreviewDatabase()) return NextResponse.json({ error: PREVIEW_DATABASE_ERROR }, { status: 503 });
  let site: URL;
  try { site = applicationOrigin(); } catch { return NextResponse.json({ error: "Deletion status URL is not configured" }, { status: 503 }); }
  const { confirmationCode } = await processInstagramDataDeletion(payload.user_id!, payload.requestId!);
  const url = new URL("/data-deletion", site);
  url.searchParams.set("confirmation", confirmationCode);
  return NextResponse.json({ url: url.toString(), confirmation_code: confirmationCode }, { headers: { "Cache-Control": "no-store" } });
}
