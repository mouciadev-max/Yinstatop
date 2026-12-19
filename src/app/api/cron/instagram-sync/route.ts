import { NextRequest,NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { instagramConfig } from "@/lib/instagram/config";
import { syncInstagramAccount } from "@/lib/instagram/sync";
import { recalculateCreatorRankings } from "@/lib/ranking/service";
import { PREVIEW_DATABASE_ERROR, verifyInstagramPreviewDatabase } from "@/lib/instagram/preview-database";
export const runtime="nodejs";
export const maxDuration=120;
async function run(request:NextRequest){
 const secret=process.env.INSTAGRAM_SYNC_SECRET;const auth=request.headers.get("authorization")??"";const supplied=auth.startsWith("Bearer ")?auth.slice(7):"";
 const expected=Buffer.from(secret??""),provided=Buffer.from(supplied);
 if(!expected.length||expected.length!==provided.length||!timingSafeEqual(expected,provided))return NextResponse.json({error:"Unauthorized"},{status:401});
 if(!instagramConfig().configured)return NextResponse.json({error:"Instagram integration is not configured"},{status:503});
 if(!await verifyInstagramPreviewDatabase())return NextResponse.json({error:PREVIEW_DATABASE_ERROR},{status:503});
 const lockNow=new Date();const acquired=await prisma.socialSyncJobLock.updateMany({where:{id:"instagram-daily",lockedAt:{lt:new Date(Date.now()-30*60_000)}},data:{lockedAt:lockNow}});if(!acquired.count)return NextResponse.json({error:"Instagram synchronization job is already running"},{status:409});
 try {
 const cutoff=new Date(Date.now()-23*3600_000);const accounts=await prisma.socialAccount.findMany({where:{status:"CONNECTED",platform:"INSTAGRAM",OR:[{lastSuccessfulSyncAt:null},{lastSuccessfulSyncAt:{lt:cutoff}}]},orderBy:{lastSuccessfulSyncAt:"asc"},take:10,select:{id:true}});
 let succeeded=0,failed=0,partial=0,busy=0,processed=0;
 const deadline=Date.now()+90_000;
 for(const account of accounts){
   const remainingMs=deadline-Date.now();
   if(remainingMs<20_000)break;
   const result=await syncInstagramAccount(account.id,{recalculateRankings:false,deadlineMs:Math.min(40_000,remainingMs-15_000)});
   processed++;
   if(result.ok){if(result.reason==="partial")partial++;else succeeded++;}else if(result.reason==="busy")busy++;else failed++;
 }
 const remaining=await prisma.socialAccount.count({where:{status:"CONNECTED",platform:"INSTAGRAM",OR:[{lastSuccessfulSyncAt:null},{lastSuccessfulSyncAt:{lt:cutoff}}]}});
 const rankings=await recalculateCreatorRankings();
 return NextResponse.json({processed,succeeded,partial,failed,busy,remaining,rankings});
 } finally { await prisma.socialSyncJobLock.updateMany({where:{id:"instagram-daily",lockedAt:lockNow},data:{lockedAt:new Date(0)}}).catch(()=>undefined); }
}
export const GET=run;
export const POST=run;
