import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@campus-commons/db';
import { getSessionUser } from '@/lib/session';

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { targetUserId } = (await req.json()) as { targetUserId: string };

  if (!targetUserId || targetUserId === user.id) {
    return NextResponse.json({ error: 'Invalid target' }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 });

  const status = target.isPrivate ? 'PENDING' : 'ACCEPTED';

  const follow = await prisma.follow.upsert({
    where: { senderId_receiverId: { senderId: user.id, receiverId: targetUserId } },
    update: { status },
    create: { senderId: user.id, receiverId: targetUserId, status },
  });

  return NextResponse.json({ status: follow.status }, { status: 201 });
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const type = req.nextUrl.searchParams.get('type') ?? 'followers';

  if (type === 'pending') {
    const pending = await prisma.follow.findMany({
      where: { receiverId: user.id, status: 'PENDING' },
      include: { sender: { include: { pseudonym: { select: { pseudonym: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(
      pending.map((f) => ({
        id: f.id,
        userId: f.senderId,
        pseudonym: f.sender.pseudonym?.pseudonym ?? 'Anonymous',
        createdAt: f.createdAt.toISOString(),
      })),
    );
  }

  if (type === 'followers') {
    const followers = await prisma.follow.findMany({
      where: { receiverId: user.id, status: 'ACCEPTED' },
      include: { sender: { include: { pseudonym: { select: { pseudonym: true } } } } },
    });
    return NextResponse.json(
      followers.map((f) => ({
        userId: f.senderId,
        pseudonym: f.sender.pseudonym?.pseudonym ?? 'Anonymous',
      })),
    );
  }

  const following = await prisma.follow.findMany({
    where: { senderId: user.id, status: 'ACCEPTED' },
    include: { receiver: { include: { pseudonym: { select: { pseudonym: true } } } } },
  });
  return NextResponse.json(
    following.map((f) => ({
      userId: f.receiverId,
      pseudonym: f.receiver.pseudonym?.pseudonym ?? 'Anonymous',
    })),
  );
}
