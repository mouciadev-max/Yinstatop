import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { hasComparableRankingCohort } from "@/lib/ranking/algorithm";
const daysAllowed=new Set([7,30,90]);
export async function GET(request:NextRequest){
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});if(user.role!=="CREATOR")return NextResponse.json({error:"Creator access required"},{status:403});
 const requested=Number(request.nextUrl.searchParams.get("days")??30);if(!daysAllowed.has(requested))return NextResponse.json({error:"days must be 7, 30, or 90"},{status:400});
 const creator=await prisma.creatorProfile.findUnique({where:{userId:user.id},select:{id:true,socialAccounts:{where:{platform:"INSTAGRAM",status:"CONNECTED"},take:1,select:{id:true}}}});if(!creator)return NextResponse.json({error:"Creator profile not found"},{status:404});
 if(!creator.socialAccounts.length)return NextResponse.json({days:requested,available:false,snapshots:[],topContent:[],rankingHistory:[]});
 const since=new Date(Date.now()-requested*86400_000);const [snapshots,media,rankings,rankingCohorts]=await Promise.all([prisma.creatorMetricSnapshot.findMany({where:{creatorId:creator.id,metricSource:{in:["instagram_login","meta_unified"]},recordedAt:{gte:since}},orderBy:{recordedAt:"asc"}}),prisma.mediaInsight.findMany({where:{creatorId:creator.id,publishedAt:{gte:since}},orderBy:{publishedAt:"desc"},take:100}),prisma.creatorRanking.findMany({where:{creatorId:creator.id,calculatedAt:{gte:since}},orderBy:{calculatedAt:"asc"}}),prisma.creatorRanking.groupBy({by:["calculatedAt"],where:{calculatedAt:{gte:since}},_count:{_all:true}})]);
 const comparableTimes=new Set(rankingCohorts.filter((cohort)=>hasComparableRankingCohort(cohort._count._all)).map((cohort)=>cohort.calculatedAt.getTime()));
 return NextResponse.json({days:requested,available:snapshots.length>0,snapshots,topContent:media.slice().sort((a,b)=>(b.totalInteractions??-1)-(a.totalInteractions??-1)).slice(0,10),rankingHistory:rankings.filter((ranking)=>comparableTimes.has(ranking.calculatedAt.getTime()))});
}
