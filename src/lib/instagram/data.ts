import { randomBytes } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type LinkedAccount = { id: string; creatorId: string; profilePictureUrl: string | null };

/** The caller holds the account row lock, which also fences in-flight synchronization writes. */
async function eraseLinkedAccount(tx: Prisma.TransactionClient, account: LinkedAccount) {
  const { id, creatorId, profilePictureUrl } = account;
  await tx.socialAccount.delete({ where: { id } });
  await tx.mediaInsight.deleteMany({ where: { creatorId } });
  await tx.creatorMetricSnapshot.deleteMany({ where: { creatorId, metricSource: { in: ["instagram_login", "meta_unified"] } } });
  await tx.creatorRanking.deleteMany({ where: { creatorId } });
  if (profilePictureUrl) {
    await tx.creatorProfile.updateMany({ where: { id: creatorId, avatarUrl: profilePictureUrl }, data: { avatarUrl: null } });
  }
  await tx.creatorProfile.update({ where: { id: creatorId }, data: { followers: 0, engagementRate: 0, averageLikes: 0, averageComments: 0, totalReach: 0, instagramUrl: null } });
}

export async function eraseInstagramCreatorData(creatorId: string) {
  await prisma.$transaction(async (tx) => {
    const creator = await tx.creatorProfile.findUnique({ where: { id: creatorId }, select: { userId: true } });
    if (!creator) return;
    await tx.instagramOAuthPending.deleteMany({ where: { OR: [{ creatorId }, { boundUserId: creator.userId }] } });
    await tx.instagramOAuthState.deleteMany({ where: { boundUserId: creator.userId } });
    const accounts = await tx.$queryRaw<LinkedAccount[]>`
      SELECT id, "creatorId", "profilePictureUrl" FROM "SocialAccount"
      WHERE "creatorId" = ${creatorId} AND platform = 'INSTAGRAM' FOR UPDATE
    `;
    for (const account of accounts) await eraseLinkedAccount(tx, account);
  }, { timeout: 15_000 });
}

export async function eraseInstagramAccountData(instagramAccountId: string) {
  return prisma.$transaction(async (tx) => {
    await tx.instagramOAuthPending.deleteMany({ where: { instagramAccountId } });
    const accounts = await tx.$queryRaw<LinkedAccount[]>`
      SELECT id, "creatorId", "profilePictureUrl" FROM "SocialAccount"
      WHERE "instagramAccountId" = ${instagramAccountId} AND platform = 'INSTAGRAM' FOR UPDATE
    `;
    for (const account of accounts) await eraseLinkedAccount(tx, account);
    return accounts.length > 0;
  }, { timeout: 15_000 });
}

export async function processInstagramDataDeletion(instagramAccountId: string, requestId: string) {
  const confirmationCode = randomBytes(20).toString("hex");
  try {
    return await prisma.$transaction(async (tx) => {
      const receipt = await tx.socialDeletionReceipt.create({ data: { id: requestId, confirmationCode, status: "COMPLETED", completedAt: new Date() } });
      const identity = { OR: [{ instagramAccountId }, { metaSystemUserId: instagramAccountId }] };
      await tx.instagramOAuthPending.deleteMany({ where: identity });
      const accounts = await tx.$queryRaw<LinkedAccount[]>`
        SELECT id, "creatorId", "profilePictureUrl" FROM "SocialAccount"
        WHERE platform = 'INSTAGRAM' AND ("instagramAccountId" = ${instagramAccountId} OR "metaSystemUserId" = ${instagramAccountId})
        ORDER BY id FOR UPDATE
      `;
      for (const account of accounts) await eraseLinkedAccount(tx, account);
      return { confirmationCode: receipt.confirmationCode!, replay: false };
    }, { timeout: 15_000 });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      const receipt = await prisma.socialDeletionReceipt.findUnique({ where: { id: requestId }, select: { confirmationCode: true } });
      if (receipt?.confirmationCode) return { confirmationCode: receipt.confirmationCode, replay: true };
    }
    throw error;
  }
}
