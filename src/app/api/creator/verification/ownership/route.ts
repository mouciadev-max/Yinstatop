import { createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { hasSameOrigin } from "@/lib/auth/csrf";

export const runtime = "nodejs";
const normalize = (v: string) => v.trim().replace(/^@/, "").replace(/\/$/, "").toLowerCase();
function mac(v: string) { const secret=process.env.AUTH_SECRET; if(!secret) throw new Error("Unavailable"); return createHmac("sha256",secret).update(`creator-ownership:v1:${v}`).digest("hex"); }
export async function GET() {
  const user=await getCurrentUser(); if(!user) return NextResponse.json({error:"Unauthorized"},{status:401});
  if(user.role!=="CREATOR"||!user.creatorProfile) return NextResponse.json({error:"Creator access required"},{status:403});
  const [ownership, account, emailVerification] = await Promise.all([
    prisma.creatorOwnershipVerification.findFirst({where:{userId:user.id},orderBy:{createdAt:"desc"},select:{id:true,instagramUsername:true,status:true,expiresAt:true,requestedAt:true,createdAt:true}}),
    prisma.socialAccount.findFirst({where:{creatorId:user.creatorProfile.id,status:"CONNECTED"},select:{username:true}}),
    prisma.emailVerificationState.findUnique({where:{userId:user.id},select:{verifiedAt:true}}),
  ]);
  return NextResponse.json({emailVerified:Boolean(emailVerification),email:user.email,ownership:ownership && ownership.expiresAt<=new Date() && ["CHALLENGE_ISSUED","PENDING_REVIEW"].includes(ownership.status)?{...ownership,status:"EXPIRED"}:ownership,officialInstagramConnected:Boolean(account),connectedUsername:account?.username??null});
}
export async function POST(request:NextRequest) {
  if(!hasSameOrigin(request)) return NextResponse.json({error:"Invalid request origin"},{status:403});
  const user=await getCurrentUser(); if(!user) return NextResponse.json({error:"Unauthorized"},{status:401});
  if(user.role!=="CREATOR"||!user.creatorProfile) return NextResponse.json({error:"Creator access required"},{status:403});
  const body=await request.json().catch(()=>null); const action=body?.action;
  if(action==="challenge") {
    const username=normalize(typeof body.username==="string"?body.username:"");
    if(!/^[a-z0-9._]{1,30}$/.test(username)) return NextResponse.json({error:"Enter a valid Instagram username."},{status:400});
    const duplicate=await prisma.creatorOwnershipVerification.findFirst({where:{instagramUsername:username,status:"VERIFIED",userId:{not:user.id}},select:{id:true}});
    if(duplicate) return NextResponse.json({error:"That account is already verified to another creator."},{status:409});
    const now=new Date();
    const outstanding=await prisma.creatorOwnershipVerification.findFirst({where:{userId:user.id,status:{in:["CHALLENGE_ISSUED","PENDING_REVIEW"]},expiresAt:{gt:now}},orderBy:{createdAt:"desc"}});
    if(outstanding&&outstanding.instagramUsername===username&&outstanding.status==="CHALLENGE_ISSUED") return NextResponse.json({error:"A challenge is already active. Use it or wait for it to expire."},{status:409});
    const challenge=`YINST-${randomBytes(18).toString("hex").toUpperCase()}`; const id=randomUUID();
    await prisma.$transaction(async tx=>{
      await tx.creatorOwnershipVerification.updateMany({where:{userId:user.id,status:{in:["CHALLENGE_ISSUED","PENDING_REVIEW"]}},data:{status:"EXPIRED"}});
      await tx.creatorOwnershipVerification.create({data:{id,userId:user.id,creatorId:user.creatorProfile!.id,instagramUsername:username,challengeMac:mac(`${id}:${username}:${challenge}`),expiresAt:new Date(now.getTime()+24*60*60_000)}});
      await tx.creatorVerificationEvent.create({data:{id:randomUUID(),verificationId:id,actorUserId:user.id,eventType:"CHALLENGE_ISSUED"}});
    });
    return NextResponse.json({success:true,challenge,expiresAt:new Date(now.getTime()+24*60*60_000).toISOString(),instructions:"Add this exact text to the Instagram bio, then submit the challenge for review. Submission does not verify ownership; an authorized review is still required."});
  }
  if(action==="submit") {
    const id=typeof body.id==="string"?body.id:""; const challenge=typeof body.challenge==="string"?body.challenge.trim():""; const now=new Date();
    const row=await prisma.creatorOwnershipVerification.findFirst({where:{id,userId:user.id,creatorId:user.creatorProfile.id,status:"CHALLENGE_ISSUED",expiresAt:{gt:now},attempts:{lt:5}}});
    if(!row) return NextResponse.json({error:"Challenge is invalid or expired."},{status:400});
    const expected=Buffer.from(row.challengeMac,"hex"), supplied=Buffer.from(mac(`${row.id}:${row.instagramUsername}:${challenge}`),"hex");
    const valid=expected.length===supplied.length&&timingSafeEqual(expected,supplied);
    const changed=await prisma.$transaction(async tx=>{
      const attempt=await tx.creatorOwnershipVerification.updateMany({where:{id:row.id,userId:user.id,status:"CHALLENGE_ISSUED",expiresAt:{gt:now},attempts:{lt:5}},data:{attempts:{increment:1},...(valid?{status:"PENDING_REVIEW",requestedAt:now}:{})}});
      if(!attempt.count) return false;
      if(valid) await tx.creatorVerificationEvent.create({data:{id:randomUUID(),verificationId:row.id,actorUserId:user.id,eventType:"CREATOR_SUBMITTED_FOR_REVIEW"}});
      return true;
    });
    if(!valid||!changed) return NextResponse.json({error:"Challenge is invalid or expired."},{status:400});
    return NextResponse.json({success:true,status:"PENDING_REVIEW",message:"Request recorded. Ownership remains unverified until an authorized review is available."});
  }
  return NextResponse.json({error:"Unsupported action."},{status:400});
}
