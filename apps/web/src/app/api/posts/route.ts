import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@campus-commons/db';
import { getSessionUser } from '@/lib/session';

export async function GET(req: NextRequest) {
  const sectionSlug = req.nextUrl.searchParams.get('section');
  const cursor = req.nextUrl.searchParams.get('cursor');
  const limit = 20;

  const where: Record<string, unknown> = { status: 'PUBLISHED' };
  if (sectionSlug) {
    where.section = { slug: sectionSlug };
  }

  const posts = await prisma.post.findMany({
    where,
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
    include: {
      author: {
        include: { pseudonym: { select: { pseudonym: true } } },
      },
      section: { select: { slug: true, name: true, icon: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { comments: true, votes: true } },
      votes: { select: { value: true } },
    },
  });

  const hasMore = posts.length > limit;
  const items = hasMore ? posts.slice(0, limit) : posts;

  const result = items.map((post) => ({
    id: post.id,
    title: post.title,
    body: post.body,
    isPinned: post.isPinned,
    createdAt: post.createdAt.toISOString(),
    author: post.author.pseudonym?.pseudonym ?? 'Anonymous',
    section: post.section,
    images: post.images.map((img) => ({ id: img.id, url: img.url, alt: img.alt })),
    commentCount: post._count.comments,
    score: post.votes.reduce((sum, v) => sum + v.value, 0),
  }));

  return NextResponse.json({
    posts: result,
    nextCursor: hasMore ? items[items.length - 1]?.id : null,
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await req.json();
  const { sectionSlug, title, content, imageUrls } = body as {
    sectionSlug: string;
    title?: string;
    content: string;
    imageUrls?: string[];
  };

  if (!sectionSlug || !content?.trim()) {
    return NextResponse.json({ error: 'Section and content are required' }, { status: 400 });
  }

  if (content.length > 5000) {
    return NextResponse.json({ error: 'Content too long (max 5000 chars)' }, { status: 400 });
  }

  const section = await prisma.section.findUnique({ where: { slug: sectionSlug } });
  if (!section) {
    return NextResponse.json({ error: 'Section not found' }, { status: 404 });
  }

  const post = await prisma.post.create({
    data: {
      authorId: user.id,
      sectionId: section.id,
      title: title?.trim() || null,
      body: content.trim(),
      images: imageUrls?.length
        ? {
            create: imageUrls.map((url, i) => ({ url, sortOrder: i })),
          }
        : undefined,
    },
    include: {
      author: { include: { pseudonym: { select: { pseudonym: true } } } },
      section: { select: { slug: true, name: true, icon: true } },
      images: true,
    },
  });

  return NextResponse.json({ id: post.id }, { status: 201 });
}
