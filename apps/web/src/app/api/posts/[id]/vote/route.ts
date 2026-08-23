import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@campus-commons/db';
import { getSessionUser } from '@/lib/session';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id: postId } = await params;
  const { value } = (await req.json()) as { value: number };

  if (value !== 1 && value !== -1 && value !== 0) {
    return NextResponse.json({ error: 'Invalid vote value' }, { status: 400 });
  }

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

  if (value === 0) {
    await prisma.vote.deleteMany({ where: { postId, userId: user.id } });
  } else {
    await prisma.vote.upsert({
      where: { postId_userId: { postId, userId: user.id } },
      update: { value },
      create: { postId, userId: user.id, value },
    });
  }

  const votes = await prisma.vote.findMany({ where: { postId } });
  const score = votes.reduce((sum, v) => sum + v.value, 0);
  const userVote = votes.find((v) => v.userId === user.id)?.value ?? 0;

  return NextResponse.json({ score, userVote });
}
