import { config } from "dotenv";
import { Client } from "pg";

config({ path: ".env.e2e.local", override: false });

const EXPECTED_DATABASE = "yinstatop_e2e";
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const LOOPBACK_ADDRESSES = new Set(["127.0.0.1", "::1"]);

function validatedUrl() {
  const value = process.env.E2E_DATABASE_URL;
  if (!value) {
    throw new Error("Set E2E_DATABASE_URL in .env.e2e.local before using E2E database commands.");
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("E2E_DATABASE_URL must be a valid PostgreSQL connection URL.");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const databaseName = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error("E2E_DATABASE_URL must use the PostgreSQL protocol.");
  }
  if (!LOOPBACK_HOSTS.has(hostname)) {
    throw new Error("E2E database safety check refused a non-local database host.");
  }
  if (databaseName !== EXPECTED_DATABASE) {
    throw new Error(`E2E database safety check requires database name ${EXPECTED_DATABASE}.`);
  }

  return { value, url, hostname, databaseName };
}

export async function assertSafeE2EDatabase() {
  const target = validatedUrl();
  const client = new Client({ connectionString: target.value, connectionTimeoutMillis: 4000 });

  try {
    await client.connect();
    const result = await client.query(
      "SELECT current_database() AS database_name, host(inet_server_addr()) AS server_address"
    );
    const actualDatabase = result.rows[0]?.database_name;
    const serverAddress = result.rows[0]?.server_address;

    if (actualDatabase !== EXPECTED_DATABASE) {
      throw new Error("E2E database safety check refused an unexpected database identity.");
    }
    if (!serverAddress || !LOOPBACK_ADDRESSES.has(serverAddress)) {
      throw new Error("E2E database safety check refused a server that did not identify as loopback.");
    }

    return {
      databaseName: actualDatabase,
      host: target.hostname,
      serverAddress,
    };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("E2E database safety check")) {
      throw error;
    }
    throw new Error("Unable to verify the local E2E database. No E2E operation was started.");
  } finally {
    await client.end().catch(() => {});
  }
}

export function getE2EChildEnvironment() {
  const target = validatedUrl();
  const authSecret = process.env.E2E_AUTH_SECRET;
  if (!authSecret || authSecret.length < 32) {
    throw new Error("Set E2E_AUTH_SECRET to a test-only random value of at least 32 characters in .env.e2e.local.");
  }
  return {
    ...process.env,
    DATABASE_URL: target.value,
    AUTH_SECRET: authSecret,
    YINSTATOP_E2E: "1",
  };
}

export function requireExplicitResetConfirmation() {
  if (process.env.E2E_ALLOW_RESET !== "YES") {
    throw new Error(
      "Database reset refused. Set E2E_ALLOW_RESET=YES only after confirming the target is your disposable local test database."
    );
  }
}
