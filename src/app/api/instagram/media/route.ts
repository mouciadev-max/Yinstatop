import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
export async function GET(request: NextRequest) {
  const user=await getCurrentUser(); if(!user) return NextResponse.json({error:"Unauthorized"},{status:401}); if(user.role!=="CREATOR") return NextResponse.json({error:"Creator access required"},{status:403});
  const limit=Math.min(100,Math.max(1,Number(request.nextUrl.searchParams.get("limit"))||24)); const cursor=request.nextUrl.searchParams.get("cursor");
  const creator=await prisma.creatorProfile.findUnique({where:{userId:user.id},select:{id:true}}); if(!creator) return NextResponse.json({error:"Creator profile not found"},{status:404});
  const media=await prisma.mediaInsight.findMany({where:{creatorId:creator.id},orderBy:[{publishedAt:"desc"},{id:"desc"}],take:limit+1,...(cursor?{cursor:{id:cursor},skip:1}:{})}); const hasMore=media.length>limit; const rows=hasMore?media.slice(0,limit):media;
  return NextResponse.json({media:rows.map(({id,instagramMediaId,mediaType,caption,permalink,publishedAt,likes,comments,reach,views,shares,saves,totalInteractions,engagementRate,lastSyncedAt})=>({id,instagramMediaId,mediaType,caption,permalink,publishedAt,likes,comments,reach,views,shares,saves,totalInteractions,engagementRate,lastSyncedAt})),nextCursor:hasMore?rows.at(-1)?.id:null});
}
