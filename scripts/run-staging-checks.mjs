import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import dotenv from "dotenv";

const staging = dotenv.parse(readFileSync(".env.staging"));
const production = dotenv.parse(readFileSync(".env"));
const env = { ...process.env };
for (const name of Object.keys(production)) if (!(name in staging)) env[name] = "";
Object.assign(env, staging, {
  DATABASE_URL: staging.DATABASE_URL,
  BACKUP_DATABASE_URL: "",
  RESTORE_DATABASE_URL: "",
  INSTAGRAM_SYNC_SECRET: "",
  YINSTATOP_STAGING_MODE: "1",
  YINSTATOP_ENV_FILE: ".env.staging",
});

const checks = [
  ["Instagram config", "npm", ["run", "instagram:check"]],
  ["Instagram callbacks", "npm", ["run", "instagram:callback-check"]],
  ["Instagram tests", "npm", ["run", "test:instagram"]],
  ["Prisma migration status", "npx", ["prisma", "migrate", "status"]],
  ["Prisma validation", "npx", ["prisma", "validate"]],
  ["Prisma client generation", "npx", ["prisma", "generate"]],
  ["TypeScript", "npx", ["tsc", "--noEmit"]],
  ["ESLint", "npx", ["eslint", "."]],
  ["Production build", "npm", ["run", "build"]],
];
const filter = process.argv[2];
const selectedChecks = filter ? checks.filter(([label]) => label.toLowerCase().includes(filter.toLowerCase())) : checks;
if (selectedChecks.length === 0) {
  console.error("No staging check matched the requested filter.");
  process.exit(2);
}
let failed = false;
for (const [label, command, args] of selectedChecks) {
  console.log(`\n=== ${label} ===`);
  const childEnv = label === "Production build" ? { ...env, NODE_ENV: "production" } : env;
  const result = spawnSync(`${command}.cmd`, args, { stdio: "inherit", env: childEnv, shell: true });
  const code = result.status ?? 1;
  console.log(`[${code === 0 ? "passed" : "failed"}] ${label} (exit ${code})`);
  if (code !== 0) failed = true;
}
process.exitCode = failed ? 1 : 0;
