import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

const messageLimit = 4000;

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "CREATOR") return NextResponse.json({ error: "Creator access only" }, { status: 403 });

    const creator = await prisma.creatorProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
    if (!creator) return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });

    const brandId = new URL(request.url).searchParams.get("brandId");
    const conversations = await prisma.conversation.findMany({
      where: { creatorId: creator.id },
      include: {
        brand: { select: { id: true, companyName: true, website: true, industry: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1 },
      },
      orderBy: { updatedAt: "desc" },
    });

    let activeConversation = null;
    if (brandId) {
      activeConversation = await prisma.conversation.findUnique({
        where: { brandId_creatorId: { brandId, creatorId: creator.id } },
        include: {
          brand: { select: { id: true, companyName: true, website: true, industry: true } },
          messages: { orderBy: { createdAt: "asc" }, take: 100 },
        },
      });
      if (!activeConversation) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });
    }

    return NextResponse.json({
      conversations: conversations.map((conversation) => ({
        id: conversation.id,
        brandId: conversation.brandId,
        brand: conversation.brand,
        lastMessage: conversation.messages[0] ?? null,
        updatedAt: conversation.updatedAt,
      })),
      activeConversation: activeConversation ? {
        id: activeConversation.id,
        brandId: activeConversation.brandId,
        brand: activeConversation.brand,
        messages: activeConversation.messages,
      } : null,
    });
  } catch (error) {
    console.error("Creator messages API error:", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Unable to load messages." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "CREATOR") return NextResponse.json({ error: "Creator access only" }, { status: 403 });

    const creator = await prisma.creatorProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
    if (!creator) return NextResponse.json({ error: "Creator profile not found" }, { status: 404 });

    const body = await request.json().catch(() => null);
    const brandId = typeof body?.brandId === "string" ? body.brandId : "";
    const content = typeof body?.content === "string" ? body.content.trim() : "";
    if (!brandId || !content) return NextResponse.json({ error: "Brand and message are required" }, { status: 400 });
    if (content.length > messageLimit) return NextResponse.json({ error: "Message is too long" }, { status: 400 });

    const conversation = await prisma.conversation.findUnique({
      where: { brandId_creatorId: { brandId, creatorId: creator.id } },
      select: { id: true },
    });
    if (!conversation) return NextResponse.json({ error: "Conversation not found" }, { status: 404 });

    const message = await prisma.$transaction(async (transaction) => {
      const created = await transaction.message.create({
        data: { conversationId: conversation.id, senderId: creator.id, senderRole: "CREATOR", content },
      });
      await transaction.conversation.update({ where: { id: conversation.id }, data: { updatedAt: created.createdAt } });
      return created;
    });

    return NextResponse.json({ success: true, message: {
      id: message.id,
      conversationId: message.conversationId,
      content: message.content,
      senderRole: message.senderRole,
      createdAt: message.createdAt,
    } });
  } catch (error) {
    console.error("Creator message send failed:", error instanceof Error ? error.name : "UnknownError");
    return NextResponse.json({ error: "Unable to send message." }, { status: 500 });
  }
}
