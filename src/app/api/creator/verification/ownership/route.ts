import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasSameOrigin } from "@/lib/auth/csrf";

export const runtime = "nodejs";
export async function GET() {
  const user=await getCurrentUser(); if(!user) return NextResponse.json({error:"Unauthorized"},{status:401});
  if(user.role!=="CREATOR"||!user.creatorProfile) return NextResponse.json({error:"Creator access required"},{status:403});
  const [ownership, account, emailVerification] = await Promise.all([
    prisma.creatorOwnershipVerification.findFirst({where:{userId:user.id},orderBy:{createdAt:"desc"},select:{id:true,instagramUsername:true,status:true,expiresAt:true,requestedAt:true,createdAt:true}}),
    prisma.socialAccount.findFirst({where:{creatorId:user.creatorProfile.id,platform:"INSTAGRAM",status:"CONNECTED",OR:[{tokenExpiresAt:null},{tokenExpiresAt:{gt:new Date()}}]},select:{username:true}}),
    prisma.emailVerificationState.findUnique({where:{userId:user.id},select:{verifiedAt:true}}),
  ]);
  return NextResponse.json({emailVerified:Boolean(emailVerification),email:user.email,ownership:ownership && ownership.expiresAt<=new Date() && ["CHALLENGE_ISSUED","PENDING_REVIEW"].includes(ownership.status)?{...ownership,status:"EXPIRED"}:ownership,officialInstagramConnected:Boolean(account),connectedUsername:account?.username??null});
}
export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "CREATOR") return NextResponse.json({ error: "Creator access required" }, { status: 403 });
  return NextResponse.json({ error: "Connect a professional Instagram account through Meta in Creator Settings." }, { status: 410 });
}
