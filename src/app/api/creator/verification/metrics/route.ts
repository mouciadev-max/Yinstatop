import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { prisma } from "@/lib/prisma";

const optionalCount=(v:unknown)=>v===null||v===undefined||v===""?null:Number.isSafeInteger(v)&&Number(v)>=0?Number(v):undefined;
const optionalAverage=(v:unknown)=>v===null||v===undefined||v===""?null:typeof v==="number"&&Number.isFinite(v)&&v>=0?v:undefined;
export async function GET() {
  const user=await getCurrentUser(); if(!user) return NextResponse.json({error:"Unauthorized"},{status:401});
  if(user.role!=="CREATOR"||!user.creatorProfile) return NextResponse.json({error:"Creator access required"},{status:403});
  const submissions=await prisma.creatorMetricSubmission.findMany({where:{userId:user.id},orderBy:{createdAt:"desc"},take:5,select:{id:true,instagramUsername:true,followers:true,following:true,postCount:true,averageLikes:true,averageComments:true,publicReelViews:true,estimatedEngagementRate:true,sampleSize:true,observedAt:true,provenance:true,verificationStatus:true,createdAt:true}});
  return NextResponse.json({submissions});
}
export async function POST(request:NextRequest) {
  if(!hasSameOrigin(request)) return NextResponse.json({error:"Invalid request origin"},{status:403});
  const user=await getCurrentUser(); if(!user) return NextResponse.json({error:"Unauthorized"},{status:401});
  if(user.role!=="CREATOR"||!user.creatorProfile) return NextResponse.json({error:"Creator access required"},{status:403});
  const body=await request.json().catch(()=>null); const username=typeof body?.username==="string"?body.username.trim().replace(/^@/,"").toLowerCase():"";
  const followers=optionalCount(body?.followers), following=optionalCount(body?.following), postCount=optionalCount(body?.postCount);
  const averageLikes=optionalAverage(body?.averageLikes), averageComments=optionalAverage(body?.averageComments), publicReelViews=optionalAverage(body?.publicReelViews);
  const sampleSize=Number(body?.sampleSize);
  if(!/^[a-z0-9._]{1,30}$/.test(username)||[followers,following,postCount].includes(undefined)||[averageLikes,averageComments,publicReelViews].includes(undefined)||!Number.isInteger(sampleSize)||sampleSize<1||sampleSize>12) return NextResponse.json({error:"Provide valid public metrics and a sample size from 1 to 12."},{status:400});
  if([followers,following,postCount,averageLikes,averageComments,publicReelViews].every(value=>value===null)) return NextResponse.json({error:"Enter at least one public metric."},{status:400});
  const engagement=typeof followers==="number"&&followers>0&&typeof averageLikes==="number"&&typeof averageComments==="number"?((averageLikes+averageComments)/followers)*100:null;
  const observedAt=new Date();
  const submission=await prisma.creatorMetricSubmission.create({data:{id:randomUUID(),userId:user.id,creatorId:user.creatorProfile.id,instagramUsername:username,followers,following,postCount,averageLikes,averageComments,publicReelViews,estimatedEngagementRate:engagement,sampleSize,observedAt,provenance:"SELF_REPORTED",verificationStatus:"PENDING_REVIEW"},select:{id:true,instagramUsername:true,sampleSize:true,observedAt:true,verificationStatus:true,provenance:true}});
  return NextResponse.json({success:true,submission,message:"Submitted for review. These self-reported metrics are not verified and are not used in rankings."},{status:201});
}
