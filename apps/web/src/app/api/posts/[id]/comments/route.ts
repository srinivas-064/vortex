import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@campus-commons/db';
import { getSessionUser } from '@/lib/session';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: postId } = await params;

  const comments = await prisma.comment.findMany({
    where: { postId, status: 'PUBLISHED', parentId: null },
    orderBy: { createdAt: 'asc' },
    include: {
      author: { include: { pseudonym: { select: { pseudonym: true } } } },
      replies: {
        where: { status: 'PUBLISHED' },
        orderBy: { createdAt: 'asc' },
        include: {
          author: { include: { pseudonym: { select: { pseudonym: true } } } },
        },
      },
    },
  });

  const result = comments.map((c) => ({
    id: c.id,
    body: c.body,
    author: c.author.pseudonym?.pseudonym ?? 'Anonymous',
    createdAt: c.createdAt.toISOString(),
    replies: c.replies.map((r) => ({
      id: r.id,
      body: r.body,
      author: r.author.pseudonym?.pseudonym ?? 'Anonymous',
      createdAt: r.createdAt.toISOString(),
    })),
  }));

  return NextResponse.json(result);
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id: postId } = await params;
  const { body, parentId } = (await req.json()) as { body: string; parentId?: string };

  if (!body?.trim() || body.length > 2000) {
    return NextResponse.json({ error: 'Invalid comment' }, { status: 400 });
  }

  const post = await prisma.post.findUnique({ where: { id: postId } });
  if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

  const comment = await prisma.comment.create({
    data: {
      postId,
      authorId: user.id,
      body: body.trim(),
      parentId: parentId || null,
    },
    include: {
      author: { include: { pseudonym: { select: { pseudonym: true } } } },
    },
  });

  return NextResponse.json(
    {
      id: comment.id,
      body: comment.body,
      author: comment.author.pseudonym?.pseudonym ?? 'Anonymous',
      createdAt: comment.createdAt.toISOString(),
      replies: [],
    },
    { status: 201 },
  );
}
