import NextAuth from 'next-auth';
import Google from 'next-auth/providers/google';
import { PrismaAdapter } from '@auth/prisma-adapter';
import { prisma } from '@campus-commons/db';
import { generatePseudonym } from '@campus-commons/api';

const allowedDomains = (process.env.CAMPUS_EMAIL_DOMAINS ?? 'kgpian.iitkgp.ac.in')
  .split(',')
  .map((d) => d.trim().toLowerCase());

function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const domain = email.split('@')[1]?.toLowerCase();
  return domain ? allowedDomains.includes(domain) : false;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: 'database' },
  providers: [Google],
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        if (!isAllowedEmail(user.email)) {
          return '/auth/error?error=AccessDenied';
        }
      }
      return true;
    },
    async session({ session, user }) {
      session.user.id = user.id;

      const pseudonym = await prisma.publicPseudonym.findUnique({
        where: { userId: user.id },
      });

      return {
        ...session,
        pseudonym: pseudonym?.pseudonym ?? null,
      };
    },
  },
  events: {
    async createUser({ user }) {
      if (!user.id) return;

      let attempts = 0;
      while (attempts < 10) {
        const name = generatePseudonym();
        try {
          await prisma.publicPseudonym.create({
            data: { userId: user.id, pseudonym: name },
          });
          return;
        } catch {
          attempts++;
        }
      }
      await prisma.publicPseudonym.create({
        data: { userId: user.id, pseudonym: `User${user.id.slice(0, 8)}` },
      });
    },
  },
});
