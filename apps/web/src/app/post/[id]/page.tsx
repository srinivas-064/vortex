import { prisma } from '@campus-commons/db';
import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import Link from 'next/link';
import { CommentSection } from '@/components/comment-section';
import { VoteButtons } from '@/components/vote-buttons';

function timeAgo(date: Date) {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session) redirect('/auth/signin');

  const { id } = await params;

  const post = await prisma.post.findUnique({
    where: { id, status: 'PUBLISHED' },
    include: {
      author: { include: { pseudonym: { select: { pseudonym: true } } } },
      section: { select: { slug: true, name: true, icon: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { comments: true } },
      votes: { select: { value: true, userId: true } },
    },
  });

  if (!post) notFound();

  const authorName = post.author.pseudonym?.pseudonym ?? 'Anonymous';
  const score = post.votes.reduce((sum, v) => sum + v.value, 0);
  const userVote = post.votes.find((v) => v.userId === session.user?.id)?.value ?? 0;

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/home" className="transition-colors hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href={`/section/${post.section.slug}`} className="transition-colors hover:text-foreground">
          {post.section.icon} {post.section.name}
        </Link>
      </div>

      {/* Post */}
      <article className="rounded-2xl border bg-card shadow-sm">
        <div className="p-6">
          {/* Author */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-light text-sm font-bold text-primary-foreground">
              {authorName.charAt(0)}
            </div>
            <div>
              <span className="font-semibold">{authorName}</span>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span>{timeAgo(post.createdAt)}</span>
                <span>in</span>
                <Link
                  href={`/section/${post.section.slug}`}
                  className="font-medium text-primary transition-colors hover:text-primary-light"
                >
                  {post.section.icon} {post.section.name}
                </Link>
              </div>
            </div>
          </div>

          {/* Title & Body */}
          {post.title && (
            <h1 className="text-xl font-bold tracking-tight mb-3">{post.title}</h1>
          )}
          <div className="text-sm leading-relaxed whitespace-pre-wrap">{post.body}</div>

          {/* Images */}
          {post.images.length > 0 && (
            <div className={`mt-4 gap-3 ${post.images.length === 1 ? 'flex' : 'grid grid-cols-2'}`}>
              {post.images.map((img) => (
                <div key={img.id} className="overflow-hidden rounded-xl bg-muted transition-transform duration-300 hover:scale-[1.01]">
                  <img
                    src={img.url}
                    alt={img.alt ?? ''}
                    className="w-full object-cover max-h-96"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="mt-5 flex items-center gap-3 pt-4 border-t">
            <VoteButtons postId={post.id} initialScore={score} initialUserVote={userVote} />
            <span className="text-sm text-muted-foreground">
              {post._count.comments} comment{post._count.comments !== 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </article>

      {/* Comments */}
      <div className="rounded-2xl border bg-card p-6 shadow-sm">
        <CommentSection postId={post.id} />
      </div>
    </div>
  );
}
