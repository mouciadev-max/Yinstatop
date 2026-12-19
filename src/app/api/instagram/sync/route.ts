import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";
import { syncInstagramAccount } from "@/lib/instagram/sync";
import { hasSameOrigin } from "@/lib/auth/csrf";
import { NextRequest } from "next/server";
import { PREVIEW_DATABASE_ERROR, verifyInstagramPreviewDatabase } from "@/lib/instagram/preview-database";
// Keep the manual sync within Vercel Hobby's configurable function ceiling.
// The service deadline should be configured below this limit in hosted staging.
export const maxDuration=60;
export async function POST(request: NextRequest){
 if(!hasSameOrigin(request))return NextResponse.json({error:"Invalid request origin"},{status:403});
 const user=await getCurrentUser();if(!user)return NextResponse.json({error:"Unauthorized"},{status:401});if(user.role!=="CREATOR")return NextResponse.json({error:"Creator access required"},{status:403});
 if(!await verifyInstagramPreviewDatabase())return NextResponse.json({error:PREVIEW_DATABASE_ERROR},{status:503});
 const account=await prisma.socialAccount.findFirst({where:{creator:{userId:user.id},platform:"INSTAGRAM"}});if(!account)return NextResponse.json({error:"Instagram is not connected"},{status:404});if(account.status!=="CONNECTED")return NextResponse.json({error:"Reconnect Instagram to resume synchronization"},{status:409});
 const recent=await prisma.socialSyncLog.findFirst({where:{socialAccountId:account.id,startedAt:{gte:new Date(Date.now()-15*60_000)}},orderBy:{startedAt:"desc"},select:{status:true,startedAt:true}});
 if(recent?.status==="RUNNING")return NextResponse.json({error:"A synchronization is already in progress."},{status:409});
 if(recent?.status==="SUCCESS"||recent?.status==="PARTIAL")return NextResponse.json({error:"A synchronization completed recently. Try again after the 15-minute refresh interval."},{status:429});
 if(recent?.status==="FAILED"&&Date.now()-recent.startedAt.getTime()<30_000)return NextResponse.json({error:"The previous sync failed. Wait 30 seconds before retrying."},{status:429});
 const result=await syncInstagramAccount(account.id,{deadlineMs:40_000});return NextResponse.json(result,{status:result.ok?200:result.reason==="busy"?409:502});
}
