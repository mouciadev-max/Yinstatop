import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { instagramConfig, META_UNIFIED_REQUIRED_SCOPES, providerFromDatabase } from "@/lib/instagram/config";
import { encryptToken } from "@/lib/instagram/encryption";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { shouldUseSecureCookies } from "@/lib/auth/cookie-security";
import { exchangeForLongLivedToken } from "@/lib/instagram/tokens";
import { exchangeUnifiedAuthorizationCode, getUnifiedConnection, UnifiedLoginError } from "@/lib/instagram/unified";
import { hashState, validState } from "@/lib/instagram/state";
import { consumeOAuthState } from "@/lib/instagram/state-store";
import { syncInstagramAccount } from "@/lib/instagram/sync";
import { instagramSafeRedirect } from "@/lib/instagram/redirect";
import { canCompleteInstagramFlow } from "@/lib/instagram/authorization";
import { logInstagramOAuthFailure } from "@/lib/instagram/diagnostics";
import { initialInstagramSyncOutcome } from "@/lib/instagram/initial-sync";
import { verifyInstagramPreviewDatabase } from "@/lib/instagram/preview-database";
import { matchesCanonicalPreviewRequest } from "@/lib/app-origin";
export const runtime = "nodejs";
export const maxDuration = 120;
const stateCookieName = process.env.NODE_ENV === "production" ? "__Host-yinstatop_instagram_state" : "instagram_oauth_state";

async function handleUnifiedCallback(req: NextRequest, code: string, boundUserId: string, stateConfigId: string | null) {
 const config = instagramConfig("meta_unified");
 if (!config.configured || !stateConfigId || stateConfigId !== config.configId) return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/creator/settings?instagram=config_changed"));
 let phase = "authorization_code_exchange";
 try {
  const exchanged = await exchangeUnifiedAuthorizationCode(code);
  phase = "token_validation_and_account_discovery";
  const connection = await getUnifiedConnection(exchanged.accessToken);
  if (!connection.accounts.length) {
   // Keep the outcome useful for diagnostics without logging Meta IDs, tokens,
   // callback query parameters, or any other authorization material.
   logInstagramOAuthFailure("unified_callback_no_assigned_accounts", "account_discovery");
   return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/creator/settings?instagram=no_accounts"));
  }

  phase = "pending_account_persistence";
  const flowSecret = randomBytes(32).toString("base64url");
  const flowId = hashState(flowSecret);
  const expiresAt = new Date(Date.now() + 15 * 60_000);
  const grantedPermissions = connection.scopes.filter((scope) => META_UNIFIED_REQUIRED_SCOPES.includes(scope as typeof META_UNIFIED_REQUIRED_SCOPES[number]));
  await prisma.instagramOAuthPending.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  await prisma.instagramOAuthPending.createMany({ data: connection.accounts.map((account) => ({
   id: hashState(randomBytes(32).toString("base64url")),
   flowId,
   boundUserId,
   instagramAccountId: account.id,
   username: account.username,
   accountType: account.account_type,
   profilePictureUrl: account.profile_picture_url,
   encryptedAccessToken: encryptToken(connection.accessToken),
   tokenExpiresAt: connection.expiresAt,
   tokenIssuedAt: connection.issuedAt,
   grantedPermissions,
   authProvider: "META_UNIFIED" as const,
   tokenType: "BUSINESS_INTEGRATION_SYSTEM_USER" as const,
   clientBusinessId: connection.clientBusinessId,
   metaSystemUserId: connection.metaSystemUserId,
   configId: stateConfigId,
   expiresAt,
   creatorId: null,
  })) });
  const response = NextResponse.redirect(instagramSafeRedirect(req.url, "/instagram/select-account"));
  response.cookies.set("instagram_oauth_selection", flowSecret, { httpOnly: true, secure: shouldUseSecureCookies(), sameSite: "lax", path: "/", maxAge: 15 * 60 });
  return response;
 } catch (error) {
  logInstagramOAuthFailure("unified_callback_failed", phase, error);
  const outcome = error instanceof UnifiedLoginError && error.category === "MISSING_PERMISSION" ? "permissions_required"
   : error instanceof UnifiedLoginError && error.category === "TOKEN_INVALID" ? "token_invalid" : "error";
  return NextResponse.redirect(instagramSafeRedirect(req.url, `/dashboard/creator/settings?instagram=${outcome}`));
 }
}

export async function GET(req: NextRequest) {
 if (!matchesCanonicalPreviewRequest(req.url)) return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/creator/settings?instagram=unconfigured"));
 if (!await verifyInstagramPreviewDatabase()) return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/creator/settings?instagram=preview_database"));
 const jar=await cookies(), state=req.nextUrl.searchParams.get("state"), expected=jar.get(stateCookieName)?.value;
 jar.delete(stateCookieName);
 if(!validState(state ?? undefined, expected)) {
  logInstagramOAuthFailure("callback_state_cookie_mismatch", "state_validation");
  return NextResponse.redirect(instagramSafeRedirect(req.url, "/login?instagram=state_error"));
 }
 let stateRecord: Awaited<ReturnType<typeof consumeOAuthState>>;
 try { stateRecord = await consumeOAuthState(state!); } catch (error) {
  logInstagramOAuthFailure("callback_state_consumption_failed", "state_consumption", error);
  return NextResponse.redirect(instagramSafeRedirect(req.url, "/login?instagram=unavailable"));
 }
 if(!stateRecord.consumed) {
  logInstagramOAuthFailure("callback_state_replay_or_expired", "state_consumption");
  return NextResponse.redirect(instagramSafeRedirect(req.url, "/login?instagram=state_error"));
 }
 if (!stateRecord.boundUserId) {
  logInstagramOAuthFailure("callback_state_missing_creator_binding", "session_binding");
  return NextResponse.redirect(instagramSafeRedirect(req.url, "/login?instagram=sign_in_required"));
 }
 const sessionUser=await getCurrentUser();
 if(!canCompleteInstagramFlow({ role: sessionUser?.role, userId: sessionUser?.id, boundUserId: stateRecord.boundUserId })) {
  const destination = sessionUser?.role === "CREATOR" ? "/dashboard/creator/settings?instagram=session_changed" : sessionUser?.role === "BRAND" ? "/dashboard/brand?instagram=creator_only" : "/login?instagram=session_changed";
  return NextResponse.redirect(instagramSafeRedirect(req.url, destination));
 }
 if(req.nextUrl.searchParams.has("error")) {
  logInstagramOAuthFailure("meta_authorization_denied", "authorization_result");
  return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/creator/settings?instagram=denied"));
 }
 const provider = providerFromDatabase(stateRecord.authProvider);
 const code=req.nextUrl.searchParams.get("code"), config=instagramConfig(provider); if(!code||!config.configured) return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/creator/settings?instagram=unconfigured"));
 if (provider === "meta_unified") {
  if (stateRecord.configId !== config.configId) return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/creator/settings?instagram=unconfigured"));
  return handleUnifiedCallback(req, code, stateRecord.boundUserId, stateRecord.configId);
 }
 try {
  const tokenRes=await fetch("https://api.instagram.com/oauth/access_token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({client_id:config.appId!,client_secret:config.appSecret!,grant_type:"authorization_code",redirect_uri:config.redirectUri!,code}),signal:AbortSignal.timeout(12000)});
  if(!tokenRes.ok) throw new Error("oauth exchange failed"); const raw=await tokenRes.json() as {access_token?:string;user_id?:string;data?:{access_token:string;user_id:string;permissions?:string}[]}; const tokenData=raw.data?.length===1 ? raw.data[0] : raw;
  if(!tokenData.access_token || !tokenData.user_id) throw new Error("oauth response was incomplete");
  const longToken=await exchangeForLongLivedToken(tokenData.access_token);
  const profileRes=await fetch(`https://graph.instagram.com/v${config.version}/${tokenData.user_id}?fields=id,username,name,biography,account_type,profile_picture_url,followers_count,follows_count,media_count&access_token=${encodeURIComponent(longToken.accessToken)}`,{signal:AbortSignal.timeout(12000)});
  if(!profileRes.ok) throw new Error("profile lookup failed"); const profile=await profileRes.json() as {id:string;username:string;name?:string;account_type?:string;profile_picture_url?:string;followers_count?:number;follows_count?:number;media_count?:number};
  const user=await prisma.user.findUnique({where:{id:stateRecord.boundUserId},include:{creatorProfile:true}});
  const existing=await prisma.socialAccount.findUnique({where:{instagramAccountId:profile.id},include:{creator:{include:{user:true}}}});
  const creator=user?.role === "CREATOR" ? user.creatorProfile : null;
  if(user?.role === "BRAND") return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/brand?instagram=creator_only"));
  if(!creator) return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/creator/settings?instagram=profile_missing"));
  if(existing && existing.creatorId!==creator.id) return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/creator/settings?instagram=already_linked"));
  if(profile.account_type && !["BUSINESS","CREATOR","MEDIA_CREATOR"].includes(profile.account_type.toUpperCase())) return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/creator/settings?instagram=unsupported"));
  const permissions=("permissions" in tokenData && typeof tokenData.permissions === "string" ? tokenData.permissions.split(",") : []).map((permission)=>permission.trim()).filter(Boolean);
  const exp=longToken.expiresIn; const tokenFields={username:profile.username,accountType:profile.account_type,profilePictureUrl:profile.profile_picture_url,encryptedAccessToken:encryptToken(longToken.accessToken),tokenExpiresAt:exp?new Date(Date.now()+exp*1000):null,tokenIssuedAt:new Date(),grantedPermissions:permissions,status:"CONNECTED" as const};
  const saved=existing?await prisma.socialAccount.update({where:{id:existing.id},data:tokenFields,select:{id:true}}):await prisma.socialAccount.create({data:{...tokenFields,creatorId:creator.id,instagramAccountId:profile.id},select:{id:true}});
  await prisma.creatorProfile.update({where:{id:creator.id},data:{followers:profile.followers_count ?? creator.followers,avatarUrl:profile.profile_picture_url ?? creator.avatarUrl,instagramUrl:`https://instagram.com/${profile.username}`}});
  let syncResult: Awaited<ReturnType<typeof syncInstagramAccount>>;
  try {
   syncResult = await syncInstagramAccount(saved.id);
  } catch {
   syncResult = { ok: false, reason: "failed" };
  }
  const outcome = initialInstagramSyncOutcome(syncResult);
  return NextResponse.redirect(instagramSafeRedirect(req.url, `/dashboard/creator/settings?instagram=${outcome}`));
 } catch (error) {
  logInstagramOAuthFailure("instagram_login_callback_failed", "legacy_callback", error);
  return NextResponse.redirect(instagramSafeRedirect(req.url, "/dashboard/creator/settings?instagram=error"));
 }
}
