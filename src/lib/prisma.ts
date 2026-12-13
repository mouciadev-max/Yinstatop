import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

declare global {
  var prismaGlobal: PrismaClient | undefined;
  var prismaPgPool: Pool | undefined;
  var prismaConnectionVerified: boolean | undefined;
}

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not defined");
  }

  if (process.env.YINSTATOP_E2E === "1") {
    const databaseUrl = new URL(connectionString);
    const hostname = databaseUrl.hostname.replace(/^\[|\]$/g, "");
    const databaseName = decodeURIComponent(databaseUrl.pathname.slice(1));
    const isLoopback = ["localhost", "127.0.0.1", "::1"].includes(hostname);
    if (
      !isLoopback ||
      databaseName !== "yinstatop_e2e" ||
      connectionString !== process.env.E2E_DATABASE_URL
    ) {
      throw new Error(
        "E2E mode requires DATABASE_URL to match E2E_DATABASE_URL for the local yinstatop_e2e database."
      );
    }
  }

  const pool = globalThis.prismaPgPool ?? new Pool({ connectionString });
  if (process.env.NODE_ENV !== "production") {
    globalThis.prismaPgPool = pool;
  }

  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({ adapter });

  return client;
}

export const prisma = globalThis.prismaGlobal ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.prismaGlobal = prisma;
}

/**
 * Verifies the database connection and logs the required success message.
 * Safe to call at startup or when DB is first accessed.
 */
export async function verifyDatabaseConnection(): Promise<boolean> {
  if (globalThis.prismaConnectionVerified) {
    return true;
  }

  try {
    await prisma.$queryRawUnsafe("SELECT 1");
    globalThis.prismaConnectionVerified = true;
    console.log("Database connected successfully!");
    return true;
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Unknown error occurred";
    console.error("Database connection failed. Please check database status and network connectivity.");
    if (process.env.NODE_ENV !== "production") {
      const sanitized = errMessage.replace(/postgres(ql)?:\/\/[^@]+@/g, "postgres://***:***@");
      console.error(`Error details: ${sanitized}`);
    }
    return false;
  }
}

// Automatically verify on first import in server environments
if (typeof window === "undefined") {
  verifyDatabaseConnection().catch(() => {});
}

export default prisma;
