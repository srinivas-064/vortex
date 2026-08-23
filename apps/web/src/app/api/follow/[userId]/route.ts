import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@campus-commons/db';
import { getSessionUser } from '@/lib/session';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { userId: senderId } = await params;
  const { action } = (await req.json()) as { action: 'accept' | 'reject' };

  const follow = await prisma.follow.findUnique({
    where: { senderId_receiverId: { senderId, receiverId: user.id } },
  });

  if (!follow || follow.status !== 'PENDING') {
    return NextResponse.json({ error: 'No pending request' }, { status: 404 });
  }

  if (action === 'accept') {
    await prisma.follow.update({
      where: { id: follow.id },
      data: { status: 'ACCEPTED' },
    });
    return NextResponse.json({ status: 'ACCEPTED' });
  }

  await prisma.follow.delete({ where: { id: follow.id } });
  return NextResponse.json({ status: 'REJECTED' });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { userId: targetId } = await params;

  await prisma.follow.deleteMany({
    where: {
      OR: [
        { senderId: user.id, receiverId: targetId },
        { senderId: targetId, receiverId: user.id },
      ],
    },
  });

  return NextResponse.json({ ok: true });
}
