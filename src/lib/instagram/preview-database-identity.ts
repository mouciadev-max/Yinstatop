export type PreviewDatabaseIdentity = { database: string; branch: string | null; project: string | null };

export function expectedPreviewDatabase(env: NodeJS.ProcessEnv = process.env) {
  if (env.VERCEL !== "1" || env.VERCEL_ENV !== "preview") return undefined;
  const branch = env.NEON_BETA_BRANCH_ID?.trim();
  const project = env.NEON_BETA_PROJECT_ID?.trim();
  if (!branch || !project || !/^br-[a-z0-9-]+$/.test(branch) || !/^[a-z0-9-]+$/.test(project)) return null;
  return { database: "neondb", branch, project };
}

export function matchesPreviewDatabase(expected: PreviewDatabaseIdentity, actual: PreviewDatabaseIdentity | undefined) {
  return Boolean(actual && actual.database === expected.database && actual.branch === expected.branch && actual.project === expected.project);
}
