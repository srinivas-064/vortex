import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { fetchBlogs } from "../api/blog.api";
import { PostCard } from "../components/post/PostCard";
import { Tabs } from "../components/ui/Tabs";
import { Button } from "../components/ui/Button";
import { Skeleton } from "../components/ui/Skeleton";
import { useToast } from "../context/ToastContext.jsx";

export default function Blogs() {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("latest");
  const sentinelRef = useRef(null);
  const loadingRef = useRef(false);
  const { addToast } = useToast();
  const limit = 6;

  const loadPage = useCallback(
    async ({ cursor = null, replace = false } = {}) => {
      if (loadingRef.current) return;
      if (!replace && !cursor) return;

      loadingRef.current = true;
      setError("");
      if (replace) setLoading(true);
      else setLoadingMore(true);

      try {
        const data = await fetchBlogs({ cursor, limit, sort: filter });
        const items = data?.blogs || [];
        setBlogs((prev) => (replace ? items : [...prev, ...items]));
        setNextCursor(data?.nextCursor || null);
        setHasMore(
          typeof data?.hasMore === "boolean"
            ? data.hasMore
            : Boolean(data?.nextCursor)
        );
      } catch (err) {
        const msg =
          err?.response?.data?.message || err?.message || "Failed to load blogs";
        setError(msg);
        addToast({ title: "Error", description: msg });
      } finally {
        loadingRef.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [addToast, filter]
  );

  useEffect(() => {
    setBlogs([]);
    setHasMore(true);
    setNextCursor(null);
    loadPage({ cursor: null, replace: true });
  }, [loadPage]);

  useEffect(() => {
    if (!sentinelRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          hasMore &&
          nextCursor &&
          !loadingRef.current
        ) {
          loadPage({ cursor: nextCursor, replace: false });
        }
      },
      { rootMargin: "200px" }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasMore, nextCursor, loadPage]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-indigo-400 uppercase tracking-widest">
            Blogs
          </p>
          <h1 className="text-3xl font-black text-white">
            Campus stories & tips
          </h1>
        </div>
        <Link to="/blogs/new">
          <Button>Create Blog</Button>
        </Link>
      </div>

      <Tabs
        value={filter}
        onChange={setFilter}
        options={[
          { value: "latest", label: "Latest" },
          { value: "likes", label: "Most liked" },
        ]}
      />

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="glass border border-white/5 rounded-2xl p-4 space-y-3 animate-pulse"
            >
              <Skeleton className="h-40 w-full bg-slate-700/50" />
              <Skeleton className="h-5 w-3/4 bg-slate-700/50" />
              <Skeleton className="h-4 w-1/2 bg-slate-700/50" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="glass-panel border border-red-500/30 rounded-2xl p-6 text-center text-red-400 font-medium">
          {error}
        </div>
      ) : blogs.length ? (
        <div className="grid gap-6 sm:grid-cols-2">
          {blogs.map((b) => (
            <PostCard key={b.id || b._id} post={b} />
          ))}
        </div>
      ) : (
        <div className="glass border border-white/10 border-dashed rounded-2xl p-10 text-center text-indigo-300/60 font-medium">
          No blogs yet. Be the first to post!
        </div>
      )}
      {blogs.length > 0 && (
        <div className="py-4 flex items-center justify-center text-sm text-indigo-300/60 font-medium">
          {loadingMore
            ? "Loading more..."
            : hasMore
              ? "Scroll to load more"
              : "No more blogs"}
        </div>
      )}
      <div ref={sentinelRef} />
    </div>
  );
}
