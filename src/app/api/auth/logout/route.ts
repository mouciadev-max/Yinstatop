import { NextRequest, NextResponse } from "next/server";
import { destroySession } from "@/lib/auth/session";
import { hasSameOrigin } from "@/lib/auth/csrf";

export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ success: false, error: "Invalid request origin" }, { status: 403 });
  await destroySession();
  return NextResponse.json({ success: true });
}
