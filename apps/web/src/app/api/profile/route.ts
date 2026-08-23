import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@campus-commons/db';
import { getSessionUser } from '@/lib/session';

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { bio, isPrivate } = (await req.json()) as { bio?: string; isPrivate?: boolean };

  if (bio !== undefined) {
    await prisma.publicPseudonym.update({
      where: { userId: user.id },
      data: { bio: bio.slice(0, 200) },
    });
  }

  if (isPrivate !== undefined) {
    await prisma.user.update({
      where: { id: user.id },
      data: { isPrivate },
    });
  }

  return NextResponse.json({ ok: true });
}
