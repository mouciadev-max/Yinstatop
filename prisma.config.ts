import "dotenv/config";
import { defineConfig } from "prisma/config";

const databaseUrl = process.env.YINSTATOP_E2E === "1"
  ? process.env.E2E_DATABASE_URL
  : process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    process.env.YINSTATOP_E2E === "1"
      ? "E2E_DATABASE_URL is required for E2E Prisma commands."
      : "DATABASE_URL is required for Prisma commands."
  );
}

if (process.env.YINSTATOP_E2E === "1") {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw new Error("E2E_DATABASE_URL must be a valid local PostgreSQL URL.");
  }
  const host = parsedUrl.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  const databaseName = decodeURIComponent(parsedUrl.pathname.replace(/^\//, ""));
  if (
    !["localhost", "127.0.0.1", "::1"].includes(host) ||
    databaseName !== "yinstatop_e2e"
  ) {
    throw new Error("E2E Prisma commands are restricted to local database yinstatop_e2e.");
  }
  if (process.argv.includes("reset") && process.env.E2E_ALLOW_RESET !== "YES") {
    throw new Error("E2E Prisma reset requires E2E_ALLOW_RESET=YES.");
  }
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});
