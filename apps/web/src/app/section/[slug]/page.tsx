import { prisma } from '@campus-commons/db';
import { notFound } from 'next/navigation';
import { PostCard } from '@/components/post-card';
import { CreatePost } from '@/components/create-post';
import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function SectionPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await auth();
  if (!session) redirect('/auth/signin');

  const { slug } = await params;

  const section = await prisma.section.findUnique({
    where: { slug },
    include: {
      rules: { orderBy: { sortOrder: 'asc' } },
    },
  });

  if (!section) notFound();

  const posts = await prisma.post.findMany({
    where: { sectionId: section.id, status: 'PUBLISHED' },
    orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
    take: 20,
    include: {
      author: { include: { pseudonym: { select: { pseudonym: true } } } },
      section: { select: { slug: true, name: true, icon: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      _count: { select: { comments: true } },
      votes: { select: { value: true } },
    },
  });

  const postData = posts.map((post) => ({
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

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Section header */}
      <div className="rounded-2xl border bg-card p-6 shadow-sm transition-all duration-300 hover:shadow-md">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary-muted to-primary/10 text-3xl transition-transform duration-300 hover:scale-110 hover:rotate-6">
            {section.icon ?? '📌'}
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{section.name}</h1>
            {section.description && (
              <p className="mt-0.5 text-sm text-muted-foreground">{section.description}</p>
            )}
          </div>
        </div>

        {/* Rules */}
        {section.rules.length > 0 && (
          <div className="mt-4 rounded-xl bg-muted/50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Rules</p>
            <ul className="space-y-1">
              {section.rules.map((rule) => (
                <li key={rule.id} className="text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">{rule.title}</span>
                  {rule.body && <span> &mdash; {rule.body}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Create post */}
      <CreatePost sectionSlug={section.slug} sectionName={section.name} />

      {/* Posts */}
      {postData.length > 0 ? (
        <div className="space-y-4">
          {postData.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border bg-card p-12 text-center transition-all duration-300 hover:shadow-md">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-muted text-3xl transition-transform duration-500 hover:rotate-12">
            {section.icon ?? '📌'}
          </div>
          <h2 className="text-lg font-semibold">No posts yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Be the first to post in {section.name}!
          </p>
        </div>
      )}
    </div>
  );
}
