import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
export const OAUTH_STATE_TTL_MS = 10 * 60_000;
export function createState() { return randomBytes(32).toString("base64url"); }
export function hashState(input: string) { return createHash("sha256").update(input).digest("hex"); }
export type OAuthStateStore = {
  deleteMany(args: { where: { id: string; boundUserId: string | null; expiresAt: { gt: Date } } }): Promise<{ count: number }>;
};
export type OAuthStateRecord = { boundUserId: string | null; expiresAt: Date; authProvider: string; configId: string | null };
export async function consumeOAuthStateWithStore(state: string, boundUserId: string | null, now: Date, store: OAuthStateStore) {
  const result = await store.deleteMany({ where: { id: hashState(state), boundUserId, expiresAt: { gt: now } } });
  return result.count === 1;
}
/** Read the callback metadata, then atomically claim it with a conditional delete. */
export async function consumeOAuthStateRecordWithStore(
  state: string,
  now: Date,
  findById: (id: string) => Promise<OAuthStateRecord | null>,
  store: OAuthStateStore,
) {
  const row = await findById(hashState(state));
  if (!row || row.expiresAt <= now) return null;
  return await consumeOAuthStateWithStore(state, row.boundUserId, now, store) ? row : null;
}
export function validState(input: string | undefined, expected: string | undefined, expiresAt?: Date, now = Date.now()) {
  if (!input || !expected || (expiresAt && (!Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= now))) return false;
  const actual = Buffer.from(input);
  const saved = Buffer.from(expected);
  if (actual.length !== saved.length) return false;
  return timingSafeEqual(actual, saved);
}
