import { prisma } from "@/lib/prisma";
import { expectedPreviewDatabase, matchesPreviewDatabase, type PreviewDatabaseIdentity } from "./preview-database-identity";

export const PREVIEW_DATABASE_ERROR = "Instagram is unavailable because the Preview database has not been verified. Contact the deployment administrator.";

/** Enforce the configured Neon identity before Instagram writes in Vercel Preview. */
export async function verifyInstagramPreviewDatabase() {
  const expected = expectedPreviewDatabase();
  if (expected === undefined) return true;
  if (expected === null) return false;
  try {
    const [actual] = await prisma.$queryRaw<PreviewDatabaseIdentity[]>`
      SELECT current_database() AS database,
        current_setting('neon.branch_id', true) AS branch,
        current_setting('neon.project_id', true) AS project
    `;
    return matchesPreviewDatabase(expected, actual);
  } catch {
    return false;
  }
}
