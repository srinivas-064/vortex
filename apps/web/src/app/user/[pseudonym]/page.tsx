import { prisma } from '@campus-commons/db';
import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { FollowButton } from '@/components/follow-button';

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ pseudonym: string }>;
}) {
  const session = await auth();
  if (!session) redirect('/auth/signin');

  const { pseudonym: rawPseudonym } = await params;
  const pseudonymName = decodeURIComponent(rawPseudonym);

  const profile = await prisma.publicPseudonym.findUnique({
    where: { pseudonym: pseudonymName },
    include: {
      user: {
        select: {
          id: true,
          isPrivate: true,
          createdAt: true,
          _count: {
            select: {
              posts: { where: { status: 'PUBLISHED' } },
              receivedFollows: { where: { status: 'ACCEPTED' } },
              sentFollows: { where: { status: 'ACCEPTED' } },
            },
          },
        },
      },
    },
  });

  if (!profile) notFound();

  const isOwnProfile = profile.userId === session.user?.id;

  if (isOwnProfile) redirect('/profile');

  const existingFollow = await prisma.follow.findUnique({
    where: {
      senderId_receiverId: {
        senderId: session.user!.id!,
        receiverId: profile.userId,
      },
    },
  });

  const followStatus = existingFollow?.status ?? null;

  return (
    <div className="pb-20 lg:pb-0">
      <div className="rounded-xl border bg-card p-6 text-center">
        {/* Avatar */}
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary text-3xl font-bold text-primary-foreground">
          {profile.pseudonym.charAt(0)}
        </div>

        <h1 className="mt-4 text-xl font-bold">{profile.pseudonym}</h1>

        {profile.bio && (
          <p className="mt-1 text-sm text-muted-foreground">{profile.bio}</p>
        )}

        <div className="mt-4 flex justify-center gap-6 text-sm">
          <div>
            <span className="font-bold">{profile.user._count.posts}</span>
            <span className="ml-1 text-muted-foreground">posts</span>
          </div>
          <div>
            <span className="font-bold">{profile.user._count.receivedFollows}</span>
            <span className="ml-1 text-muted-foreground">followers</span>
          </div>
          <div>
            <span className="font-bold">{profile.user._count.sentFollows}</span>
            <span className="ml-1 text-muted-foreground">following</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] text-muted-foreground">
            {profile.user.isPrivate ? '🔒 Private' : '🌐 Public'}
          </span>
          <span className="text-[11px] text-muted-foreground">
            Joined {new Date(profile.user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
          </span>
        </div>

        {/* Follow button */}
        <div className="mt-5">
          <FollowButton
            targetUserId={profile.userId}
            initialStatus={followStatus}
          />
        </div>
      </div>
    </div>
  );
}
