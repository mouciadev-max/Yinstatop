import { NextRequest, NextResponse } from "next/server";
import { signupAction } from "@/app/actions/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await signupAction(body);
    return NextResponse.json(result, { status: result.success ? 200 : 400 });
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
