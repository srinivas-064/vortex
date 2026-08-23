import { auth } from './auth';
import { prisma } from '@campus-commons/db';

export async function getSessionUser() {
  const session = await auth();
  if (!session?.user?.id) return null;

  const pseudonym = await prisma.publicPseudonym.findUnique({
    where: { userId: session.user.id },
  });

  return {
    id: session.user.id,
    pseudonym: pseudonym?.pseudonym ?? 'Anonymous',
  };
}
