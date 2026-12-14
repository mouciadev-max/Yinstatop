import { NextRequest, NextResponse } from "next/server";
import { signupAction } from "@/app/actions/auth";
import { hasSameOrigin } from "@/lib/auth/csrf";

export async function POST(req: NextRequest) {
  if (!hasSameOrigin(req)) return NextResponse.json({ success: false, error: "Invalid request origin" }, { status: 403 });
  try {
    const body = await req.json();
    const result = await signupAction(body);
    return NextResponse.json(result, { status: result.success ? 200 : result.code === "UNAVAILABLE" ? 503 : 400 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
