import { prisma } from '@campus-commons/db';
import Link from 'next/link';
import { PostCard } from '@/components/post-card';
import { CreatePost } from '@/components/create-post';

const SECTION_COLORS: Record<string, string> = {
  'campus-feed': 'from-violet-500/20 to-purple-500/20',
  confessions: 'from-pink-500/20 to-rose-500/20',
  questions: 'from-amber-500/20 to-orange-500/20',
  discussions: 'from-blue-500/20 to-cyan-500/20',
  resources: 'from-emerald-500/20 to-green-500/20',
  events: 'from-indigo-500/20 to-blue-500/20',
  'society-clubs': 'from-purple-500/20 to-fuchsia-500/20',
};

export default async function HomePage() {
  const [sections, recentPosts] = await Promise.all([
    prisma.section.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    }).catch(() => []),
    prisma.post.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      take: 20,
      include: {
        author: { include: { pseudonym: { select: { pseudonym: true } } } },
        section: { select: { slug: true, name: true, icon: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { comments: true } },
        votes: { select: { value: true } },
      },
    }).catch(() => []),
  ]);

  const postData = recentPosts.map((post) => ({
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
    <div className="space-y-8 pb-20 lg:pb-0">
      {/* Welcome banner */}
      <div className="rounded-2xl bg-gradient-to-r from-primary/10 via-primary-muted to-primary/5 p-6 sm:p-8 transition-all duration-500 hover:shadow-lg">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Welcome to Campus Commons</h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Your anonymous space for campus discussions, confessions, Q&A, events, and more. Everything
          you say here stays under your pseudonym.
        </p>
      </div>

      {/* Create post */}
      <CreatePost sectionSlug="campus-feed" sectionName="Campus Feed" />

      {/* Sections grid */}
      {sections.length > 0 && (
        <div>
          <h2 className="mb-4 text-lg font-semibold">Explore Sections</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {sections.map((section) => (
              <Link
                key={section.id}
                href={`/section/${section.slug}`}
                className="group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-sm transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:-translate-y-1"
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${SECTION_COLORS[section.slug] ?? 'from-gray-500/20 to-gray-400/20'}`}
                />
                <div className="relative">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-2xl transition-all duration-300 group-hover:scale-110 group-hover:rotate-6 group-hover:bg-primary-muted">
                      {section.icon ?? '📌'}
                    </span>
                    <div>
                      <h3 className="font-semibold transition-colors duration-200 group-hover:text-primary">{section.name}</h3>
                      {section.description && (
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          {section.description}
                        </p>
                      )}
                    </div>
                    <svg className="ml-auto w-5 h-5 text-muted-foreground opacity-0 -translate-x-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recent posts */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Recent Activity</h2>
        {postData.length > 0 ? (
          <div className="space-y-4">
            {postData.map((post) => (
              <PostCard key={post.id} post={post} showSection />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border bg-card p-12 text-center transition-all duration-300 hover:shadow-md">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-muted text-3xl transition-transform duration-500 hover:rotate-12 hover:scale-110">
              💬
            </div>
            <h2 className="text-lg font-semibold">No posts yet</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              The community is waiting for someone to break the ice. Be the first to post!
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
