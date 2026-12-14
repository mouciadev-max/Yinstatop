import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import {
  assertSafeE2EDatabase,
  getE2EChildEnvironment,
  requireExplicitResetConfirmation,
} from "./e2e-db-safety.mjs";

const ROOT = process.cwd();
const NODE = process.execPath;
const NEXT_BIN = "node_modules/next/dist/bin/next";
const PRISMA_BIN = "node_modules/prisma/build/index.js";

function runNode(args, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn(NODE, args, { cwd: ROOT, env, stdio: "inherit" });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`E2E subprocess failed${signal ? ` (${signal})` : ` with exit ${code}`}.`));
    });
  });
}

async function waitForTestServer(baseUrl, child) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error("E2E application server exited before becoming ready.");
    try {
      const response = await fetch(`${baseUrl}/api/e2e/health`, { signal: AbortSignal.timeout(2000) });
      if (response.ok) {
        const body = await response.json();
        if (body.ok === true && body.database === "yinstatop_e2e") return;
        throw new Error("E2E application server did not confirm the approved test database.");
      }
    } catch (error) {
      if (error instanceof Error && error.message.includes("did not confirm")) throw error;
    }
    await delay(750);
  }
  throw new Error("Timed out waiting for the E2E application server.");
}

async function test() {
  const identity = await assertSafeE2EDatabase();
  const env = getE2EChildEnvironment();
  const port = process.env.E2E_PORT || "3111";
  const baseUrl = process.env.E2E_BASE_URL || `http://127.0.0.1:${port}`;
  const base = new URL(baseUrl);
  const normalizedHost = base.hostname.replace(/^\[|\]$/g, "");
  if (
    !["localhost", "127.0.0.1", "::1"].includes(normalizedHost) ||
    base.port !== port ||
    !/^\d{1,5}$/.test(port) ||
    Number(port) < 1024 ||
    Number(port) > 65535
  ) {
    throw new Error("E2E_BASE_URL must use the local E2E server and configured local port.");
  }
  env.E2E_BASE_URL = baseUrl;
  env.PORT = port;
  env.NODE_ENV = "production";
  env.E2E_CHROME_PATH = process.env.E2E_CHROME_PATH || "";

  console.log(`Starting E2E server for verified local database ${identity.databaseName}.`);
  await runNode([NEXT_BIN, "build"], env);
  const server = spawn(NODE, [NEXT_BIN, "start", "-H", "127.0.0.1", "-p", port], {
    cwd: ROOT,
    env,
    stdio: "inherit",
  });

  try {
    await waitForTestServer(baseUrl, server);
    await runNode(["--test", "--test-concurrency=1", "tests/e2e/brand-creator-workflow.test.mjs", "tests/e2e/public-homepage.test.mjs"], env);
  } finally {
    if (server.exitCode === null) {
      server.kill("SIGTERM");
      await Promise.race([once(server, "exit"), delay(5000)]);
      if (server.exitCode === null) server.kill("SIGKILL");
    }
  }
}

async function main() {
  const command = process.argv[2];
  if (command === "check") {
    const identity = await assertSafeE2EDatabase();
    console.log(`E2E database safety check passed for ${identity.databaseName} on ${identity.host}.`);
    return;
  }

  if (command === "reset") {
    requireExplicitResetConfirmation();
    const identity = await assertSafeE2EDatabase();
    const env = getE2EChildEnvironment();
    console.log(`Resetting only the verified local database ${identity.databaseName}.`);
    await runNode([PRISMA_BIN, "migrate", "reset", "--force"], env);
    await runNode(["scripts/e2e-seed.mjs"], env);
    return;
  }

  if (command === "seed") {
    const identity = await assertSafeE2EDatabase();
    console.log(`Seeding only the verified local database ${identity.databaseName}.`);
    await runNode(["scripts/e2e-seed.mjs"], getE2EChildEnvironment());
    return;
  }

  if (command === "test") {
    await test();
    return;
  }

  throw new Error("Use one of: check, reset, seed, test.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "E2E operation failed.");
  process.exitCode = 1;
});
