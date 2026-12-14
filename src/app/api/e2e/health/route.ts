import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (process.env.YINSTATOP_E2E !== "1") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const result = await prisma.$queryRaw<Array<{ database: string; address: string | null }>>`
      SELECT current_database() AS database, host(inet_server_addr()) AS address
    `;
    const identity = result[0];
    if (
      identity?.database !== "yinstatop_e2e" ||
      !["127.0.0.1", "::1"].includes(identity.address ?? "")
    ) {
      return NextResponse.json({ error: "E2E database verification failed" }, { status: 503 });
    }
    return NextResponse.json({ ok: true, database: identity.database });
  } catch {
    return NextResponse.json({ error: "E2E database verification failed" }, { status: 503 });
  }
}
