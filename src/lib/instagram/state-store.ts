import { prisma } from "@/lib/prisma";
import { consumeOAuthStateRecordWithStore, hashState, OAUTH_STATE_TTL_MS } from "./state";
import { instagramConfig, providerToDatabase } from "./config";

export async function saveOAuthState(state: string, boundUserId: string | null, now = new Date(), provider = instagramConfig().provider, configId?: string) {
  await prisma.instagramOAuthState.deleteMany({ where: { expiresAt: { lt: now } } });
  await prisma.instagramOAuthState.create({ data: { id: hashState(state), boundUserId, authProvider: providerToDatabase(provider), configId, expiresAt: new Date(now.getTime() + OAUTH_STATE_TTL_MS) } });
}

/** Uses one conditional DELETE as the cross-instance, single-use claim. */
export async function consumeOAuthState(state: string, now = new Date()) {
  const row = await consumeOAuthStateRecordWithStore(
    state,
    now,
    async (id) => prisma.instagramOAuthState.findUnique({ where: { id }, select: { boundUserId: true, expiresAt: true, authProvider: true, configId: true } }),
    prisma.instagramOAuthState,
  );
  return row
    ? { consumed: true, boundUserId: row.boundUserId, authProvider: row.authProvider, configId: row.configId }
    : { consumed: false, boundUserId: null, authProvider: null, configId: null };
}
