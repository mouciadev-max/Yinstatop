import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
export async function eraseInstagramCreatorData(creatorId: string) {
  await prisma.$transaction(async (tx) => {
    await tx.mediaInsight.deleteMany({ where: { creatorId } });
    await tx.creatorMetricSnapshot.deleteMany({ where: { creatorId, metricSource: { in: ["instagram_login", "meta_unified"] } } });
    await tx.creatorRanking.deleteMany({ where: { creatorId } });
    await tx.socialAccount.deleteMany({ where: { creatorId, platform: "INSTAGRAM" } });
    await tx.creatorProfile.update({ where: { id: creatorId }, data: { followers: 0, engagementRate: 0, averageLikes: 0, averageComments: 0, totalReach: 0, instagramUrl: null } });
  });
}
export async function eraseInstagramAccountData(instagramAccountId: string) {
  const account = await prisma.socialAccount.findUnique({ where: { instagramAccountId }, select: { creatorId: true } });
  if (account) await eraseInstagramCreatorData(account.creatorId);
  return Boolean(account);
}

export async function processInstagramDataDeletion(instagramAccountId: string, requestId: string) {
  const confirmationCode = randomBytes(20).toString("hex");
  try {
    return await prisma.$transaction(async (tx) => {
      const receipt = await tx.socialDeletionReceipt.create({ data: { id: requestId, confirmationCode, status: "COMPLETED", completedAt: new Date() } });
      const identity = { OR: [{ instagramAccountId }, { metaSystemUserId: instagramAccountId }] };
      await tx.instagramOAuthPending.deleteMany({ where: identity });
      const accounts = await tx.socialAccount.findMany({ where: identity, select: { creatorId: true } });
      const creatorIds = [...new Set(accounts.map((account) => account.creatorId))];
      for (const creatorId of creatorIds) {
        await tx.mediaInsight.deleteMany({ where: { creatorId } });
        await tx.creatorMetricSnapshot.deleteMany({ where: { creatorId, metricSource: { in: ["instagram_login", "meta_unified"] } } });
        await tx.creatorRanking.deleteMany({ where: { creatorId } });
        await tx.socialAccount.deleteMany({ where: { creatorId, platform: "INSTAGRAM" } });
        await tx.creatorProfile.update({ where: { id: creatorId }, data: { followers: 0, engagementRate: 0, averageLikes: 0, averageComments: 0, totalReach: 0, instagramUrl: null } });
      }
      return { confirmationCode: receipt.confirmationCode!, replay: false };
    });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      const receipt = await prisma.socialDeletionReceipt.findUnique({ where: { id: requestId }, select: { confirmationCode: true } });
      if (receipt?.confirmationCode) return { confirmationCode: receipt.confirmationCode, replay: true };
    }
    throw error;
  }
}
