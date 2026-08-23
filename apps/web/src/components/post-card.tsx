'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { CommentSection } from './comment-section';

type PostData = {
  id: string;
  title: string | null;
  body: string;
  isPinned: boolean;
  createdAt: string;
  author: string;
  section: { slug: string; name: string; icon: string | null };
  images: { id: string; url: string; alt: string | null }[];
  commentCount: number;
  score: number;
};

function timeAgo(dateStr: string) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

export function PostCard({ post, showSection = false }: { post: PostData; showSection?: boolean }) {
  const [score, setScore] = useState(post.score);
  const [userVote, setUserVote] = useState(0);
  const [isVoting, setIsVoting] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const commentRef = useRef<HTMLDivElement>(null);
  const [commentHeight, setCommentHeight] = useState(0);

  useEffect(() => {
    if (showComments && commentRef.current) {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setCommentHeight(entry.contentRect.height);
        }
      });
      observer.observe(commentRef.current);
      return () => observer.disconnect();
    } else {
      setCommentHeight(0);
    }
  }, [showComments]);

  async function handleVote(value: number) {
    if (isVoting) return;
    setIsVoting(true);
    const newValue = userVote === value ? 0 : value;
    try {
      const res = await fetch(`/api/posts/${post.id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: newValue }),
      });
      if (res.ok) {
        const data = await res.json();
        setScore(data.score);
        setUserVote(data.userVote);
      }
    } finally {
      setIsVoting(false);
    }
  }

  return (
    <article className="group rounded-2xl border bg-card shadow-sm transition-all duration-300 hover:shadow-lg hover:border-primary/20 hover:-translate-y-0.5">
      <div className="p-5">
        {/* Header */}
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-light text-sm font-bold text-primary-foreground transition-transform duration-300 group-hover:scale-110">
            {post.author.charAt(0)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <a href={`/user/${post.author}`} className="font-semibold text-sm hover:text-primary transition-colors">{post.author}</a>
              {post.isPinned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">
                  📌 Pinned
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span>{timeAgo(post.createdAt)}</span>
              {showSection && (
                <>
                  <span>in</span>
                  <Link
                    href={`/section/${post.section.slug}`}
                    className="font-medium text-primary transition-colors hover:text-primary-light"
                  >
                    {post.section.icon} {post.section.name}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Content */}
        {post.title && (
          <Link href={`/post/${post.id}`}>
            <h3 className="text-lg font-semibold mb-1.5 transition-colors hover:text-primary">
              {post.title}
            </h3>
          </Link>
        )}
        <Link href={`/post/${post.id}`}>
          <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-wrap line-clamp-6">
            {post.body}
          </p>
        </Link>

        {/* Images */}
        {post.images.length > 0 && (
          <div className={`mt-3 gap-2 ${post.images.length === 1 ? 'flex' : 'grid grid-cols-2'}`}>
            {post.images.slice(0, 4).map((img, i) => (
              <div
                key={img.id}
                className="relative overflow-hidden rounded-xl bg-muted aspect-video cursor-pointer transition-transform duration-300 hover:scale-[1.02]"
              >
                <img
                  src={img.url}
                  alt={img.alt ?? ''}
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
                {i === 3 && post.images.length > 4 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white font-bold text-lg">
                    +{post.images.length - 4}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="mt-4 flex items-center gap-1">
          {/* Vote buttons */}
          <div className="flex items-center rounded-full border bg-muted/50 transition-colors">
            <button
              onClick={() => handleVote(1)}
              disabled={isVoting}
              className={`flex items-center gap-1 rounded-l-full px-3 py-1.5 text-sm transition-all duration-200 hover:bg-success/10 ${userVote === 1 ? 'text-success font-semibold' : 'text-muted-foreground'}`}
            >
              <svg className={`w-4 h-4 transition-transform duration-200 ${userVote === 1 ? 'scale-125' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
              </svg>
            </button>
            <span className={`text-sm font-semibold min-w-[2ch] text-center ${score > 0 ? 'text-success' : score < 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
              {score}
            </span>
            <button
              onClick={() => handleVote(-1)}
              disabled={isVoting}
              className={`flex items-center gap-1 rounded-r-full px-3 py-1.5 text-sm transition-all duration-200 hover:bg-destructive/10 ${userVote === -1 ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}
            >
              <svg className={`w-4 h-4 transition-transform duration-200 ${userVote === -1 ? 'scale-125' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>

          {/* Comments toggle */}
          <button
            onClick={() => setShowComments((prev) => !prev)}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm transition-all duration-200 hover:bg-primary/10 hover:text-primary ${showComments ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground'}`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <span>{post.commentCount}</span>
          </button>
        </div>

        {/* Inline Comment Section */}
        <div
          className="overflow-hidden transition-all duration-300 ease-in-out"
          style={{ height: showComments ? (commentHeight || 'auto') : 0, opacity: showComments ? 1 : 0 }}
        >
          <div ref={commentRef}>
            {showComments && (
              <div className="pt-4 border-t mt-4">
                <CommentSection postId={post.id} />
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
