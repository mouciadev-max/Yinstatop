import { NextRequest, NextResponse } from "next/server";
import { isMetaWebhookEvent, META_WEBHOOK_MAX_BYTES, validMetaWebhookSignature, verifyMetaWebhookChallenge } from "@/lib/instagram/webhook";

export const runtime = "nodejs";

function plain(status: number, body: string) {
  return new NextResponse(body, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function GET(request: NextRequest) {
  const result = verifyMetaWebhookChallenge(request.nextUrl.searchParams, process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN);
  if (result.status !== 200) return plain(result.status, result.status === 503 ? "Webhook verification is not configured" : "Webhook verification failed");
  return plain(200, result.challenge);
}

async function readBoundedBody(request: NextRequest): Promise<Buffer | null> {
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && /^\d+$/.test(declaredLength) && Number(declaredLength) > META_WEBHOOK_MAX_BYTES) return null;
  const reader = request.body?.getReader();
  if (!reader) return Buffer.alloc(0);

  const chunks: Buffer[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > META_WEBHOOK_MAX_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size);
}

export async function POST(request: NextRequest) {
  const appSecret = process.env.META_APP_SECRET;
  if (!appSecret) return NextResponse.json({ error: "Webhook signature validation is not configured" }, { status: 503 });

  const contentType = request.headers.get("content-type") ?? "";
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    return NextResponse.json({ error: "Expected a JSON webhook payload" }, { status: 415 });
  }

  const rawBody = await readBoundedBody(request);
  if (rawBody === null) return NextResponse.json({ error: "Webhook payload is too large" }, { status: 413 });
  if (!validMetaWebhookSignature(rawBody, request.headers.get("x-hub-signature-256"), appSecret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let event: unknown;
  try {
    event = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(rawBody));
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }
  if (!isMetaWebhookEvent(event)) return NextResponse.json({ error: "Unsupported webhook payload" }, { status: 400 });

  // No Instagram webhook fields are subscribed and there are no event side effects.
  // A duplicate delivery is therefore an idempotent acknowledgement, not repeated work.
  return NextResponse.json({ received: true }, { status: 200, headers: { "Cache-Control": "no-store" } });
}
