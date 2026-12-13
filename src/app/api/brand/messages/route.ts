import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "BRAND") {
      return NextResponse.json({ error: "Brand access only" }, { status: 403 });
    }

    const brandProfile = await prisma.brandProfile.findUnique({
      where: { userId: user.id },
    });

    if (!brandProfile) {
      return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const creatorId = searchParams.get("creatorId");
    const page = Number(searchParams.get("page")) || 1;
    const limit = Math.min(Number(searchParams.get("limit")) || 50, 100);

    let conversation;
    if (creatorId) {
      conversation = await prisma.conversation.findUnique({
        where: { brandId_creatorId: { brandId: brandProfile.id, creatorId } },
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
            skip: (page - 1) * limit,
            take: limit,
          },
          creator: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
              niche: true,
            },
          },
        },
      });
    }

    const conversations = await prisma.conversation.findMany({
      where: { brandId: brandProfile.id },
      include: {
        creator: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            niche: true,
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({
      conversations: conversations.map((c) => ({
        id: c.id,
        creatorId: c.creatorId,
        creator: c.creator,
        lastMessage: c.messages[0],
        updatedAt: c.updatedAt,
      })),
      activeConversation: conversation ? {
        id: conversation.id,
        creator: conversation.creator,
        messages: conversation.messages,
      } : null,
    });
  } catch (error: unknown) {
    console.error("Messages API error:", error);
    return NextResponse.json(
      { error: "Unable to load messages." },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (user.role !== "BRAND") {
      return NextResponse.json({ error: "Brand access only" }, { status: 403 });
    }

    const brandProfile = await prisma.brandProfile.findUnique({
      where: { userId: user.id },
    });

    if (!brandProfile) {
      return NextResponse.json({ error: "Brand profile not found" }, { status: 404 });
    }

    const body = await req.json();
    const { creatorId, content } = body;

    if (!creatorId || !content) {
      return NextResponse.json({ error: "Creator ID and content are required" }, { status: 400 });
    }

    // Find or create conversation
    let conversation = await prisma.conversation.findUnique({
      where: { brandId_creatorId: { brandId: brandProfile.id, creatorId } },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          brandId: brandProfile.id,
          creatorId,
        },
      });
    }

    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: brandProfile.id,
        senderRole: "BRAND",
        content,
      },
    });

    // Update conversation updatedAt
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      message: {
        id: message.id,
        conversationId: conversation.id,
        content: message.content,
        senderRole: message.senderRole,
        createdAt: message.createdAt,
      },
    });
  } catch (error: unknown) {
    console.error("Send message error:", error);
    return NextResponse.json(
      { error: "Unable to send message." },
      { status: 500 }
    );
  }
}
