import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@campus-commons/db';
import { getSessionUser } from '@/lib/session';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { conversationId } = await params;

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      user1: { include: { pseudonym: { select: { pseudonym: true } } } },
      user2: { include: { pseudonym: { select: { pseudonym: true } } } },
    },
  });

  if (!conversation || (conversation.user1Id !== user.id && conversation.user2Id !== user.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const messages = await prisma.message.findMany({
    where: { conversationId },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });

  await prisma.message.updateMany({
    where: { conversationId, receiverId: user.id, isRead: false },
    data: { isRead: true },
  });

  const other = conversation.user1Id === user.id ? conversation.user2 : conversation.user1;

  return NextResponse.json({
    otherUser: {
      id: other.id,
      pseudonym: other.pseudonym?.pseudonym ?? 'Anonymous',
    },
    messages: messages.map((m) => ({
      id: m.id,
      body: m.body,
      isMine: m.senderId === user.id,
      createdAt: m.createdAt.toISOString(),
      isRead: m.isRead,
    })),
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { conversationId } = await params;
  const { body } = (await req.json()) as { body: string };

  if (!body?.trim()) {
    return NextResponse.json({ error: 'Message body required' }, { status: 400 });
  }

  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
  });

  if (!conversation || (conversation.user1Id !== user.id && conversation.user2Id !== user.id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const receiverId = conversation.user1Id === user.id ? conversation.user2Id : conversation.user1Id;

  const message = await prisma.message.create({
    data: {
      conversationId,
      senderId: user.id,
      receiverId,
      body: body.trim(),
    },
  });

  await prisma.conversation.update({
    where: { id: conversationId },
    data: { updatedAt: new Date() },
  });

  return NextResponse.json({
    id: message.id,
    body: message.body,
    isMine: true,
    createdAt: message.createdAt.toISOString(),
    isRead: false,
  }, { status: 201 });
}
