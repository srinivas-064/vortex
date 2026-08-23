import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@campus-commons/db';
import { getSessionUser } from '@/lib/session';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const conversations = await prisma.conversation.findMany({
    where: {
      OR: [{ user1Id: user.id }, { user2Id: user.id }],
    },
    include: {
      user1: { include: { pseudonym: { select: { pseudonym: true } } } },
      user2: { include: { pseudonym: { select: { pseudonym: true } } } },
      messages: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
    orderBy: { updatedAt: 'desc' },
  });

  const unreadCounts = await prisma.message.groupBy({
    by: ['conversationId'],
    where: { receiverId: user.id, isRead: false },
    _count: true,
  });

  const unreadMap = new Map(unreadCounts.map((u) => [u.conversationId, u._count]));

  const result = conversations.map((c) => {
    const other = c.user1Id === user.id ? c.user2 : c.user1;
    const lastMsg = c.messages[0];
    return {
      id: c.id,
      otherUser: {
        id: other.id,
        pseudonym: other.pseudonym?.pseudonym ?? 'Anonymous',
      },
      lastMessage: lastMsg
        ? {
            body: lastMsg.body.length > 80 ? lastMsg.body.slice(0, 80) + '...' : lastMsg.body,
            createdAt: lastMsg.createdAt.toISOString(),
            isMine: lastMsg.senderId === user.id,
          }
        : null,
      unread: unreadMap.get(c.id) ?? 0,
    };
  });

  return NextResponse.json(result);
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { targetUserId, body } = (await req.json()) as { targetUserId: string; body: string };

  if (!targetUserId || !body?.trim()) {
    return NextResponse.json({ error: 'Target user and message body required' }, { status: 400 });
  }

  const areFriends = await prisma.follow.findFirst({
    where: {
      status: 'ACCEPTED',
      OR: [
        { senderId: user.id, receiverId: targetUserId },
        { senderId: targetUserId, receiverId: user.id },
      ],
    },
  });

  if (!areFriends) {
    return NextResponse.json({ error: 'You can only message friends' }, { status: 403 });
  }

  const [id1, id2] = [user.id, targetUserId].sort();

  const conversation = await prisma.conversation.upsert({
    where: { user1Id_user2Id: { user1Id: id1!, user2Id: id2! } },
    update: {},
    create: { user1Id: id1!, user2Id: id2! },
  });

  const message = await prisma.message.create({
    data: {
      conversationId: conversation.id,
      senderId: user.id,
      receiverId: targetUserId,
      body: body.trim(),
    },
  });

  await prisma.conversation.update({
    where: { id: conversation.id },
    data: { updatedAt: new Date() },
  });

  return NextResponse.json({ conversationId: conversation.id, messageId: message.id }, { status: 201 });
}
