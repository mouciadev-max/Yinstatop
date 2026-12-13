import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { authorizationUrl } from "@/lib/instagram/oauth";
import { createState } from "@/lib/instagram/state";
import { saveOAuthState } from "@/lib/instagram/state-store";
import { instagramAuthProvider, instagramConfig } from "@/lib/instagram/config";
import { getCurrentUser } from "@/lib/auth/session";
import { shouldUseSecureCookies } from "@/lib/auth/cookie-security";
import { canStartInstagramFlow } from "@/lib/instagram/authorization";
import { logInstagramOAuthFailure } from "@/lib/instagram/diagnostics";
import { instagramSafeRedirect } from "@/lib/instagram/redirect";
export const runtime = "nodejs";
const stateCookieName = process.env.NODE_ENV === "production" ? "__Host-yinstatop_instagram_state" : "instagram_oauth_state";
export async function GET(request: Request) {
  if (process.env.YINSTATOP_LOCAL_ONLY === "1") {
    return NextResponse.json({ error: "Instagram OAuth is unavailable in local-only staging mode." }, { status: 503 });
  }
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(instagramSafeRedirect(request.url, "/login?instagram=sign_in_required"));
  if (!canStartInstagramFlow(user.role)) return NextResponse.json({ error: "Creator account required" }, { status: 403 });
  const provider = instagramAuthProvider();
  if (!provider || !instagramConfig(provider).configured) return NextResponse.redirect(instagramSafeRedirect(request.url, "/dashboard/creator/settings?instagram=unconfigured"));
  const state = createState(); const jar = await cookies();
  try { await saveOAuthState(state, user.id, new Date(), provider, instagramConfig(provider).configId); }
  catch (error) {
    logInstagramOAuthFailure("oauth_start_state_persistence_failed", "state_persistence", error);
    return NextResponse.redirect(instagramSafeRedirect(request.url, "/dashboard/creator/settings?instagram=unavailable"));
  }
  jar.set(stateCookieName, state, { httpOnly:true, secure:shouldUseSecureCookies(), sameSite:"lax", path:"/", maxAge:600 });
  try { return NextResponse.redirect(authorizationUrl(state, provider)); }
  catch { return NextResponse.redirect(instagramSafeRedirect(request.url, "/dashboard/creator/settings?instagram=unconfigured")); }
}
