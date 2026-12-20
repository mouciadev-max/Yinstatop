import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user=await getCurrentUser(); if(!user) return NextResponse.json({error:"Unauthorized"},{status:401});
  if(user.role!=="CREATOR"||!user.creatorProfile) return NextResponse.json({error:"Creator access required"},{status:403});
  const submissions=await prisma.creatorMetricSubmission.findMany({where:{userId:user.id},orderBy:{createdAt:"desc"},take:5,select:{id:true,instagramUsername:true,followers:true,following:true,postCount:true,averageLikes:true,averageComments:true,publicReelViews:true,estimatedEngagementRate:true,sampleSize:true,observedAt:true,provenance:true,verificationStatus:true,createdAt:true}});
  return NextResponse.json({submissions});
}
export async function POST(request: NextRequest) {
  if (!hasSameOrigin(request)) return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.role !== "CREATOR") return NextResponse.json({ error: "Creator access required" }, { status: 403 });
  return NextResponse.json({ error: "Connect a professional Instagram account through Meta in Creator Settings." }, { status: 410 });
}
