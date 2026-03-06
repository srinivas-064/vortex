import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Megaphone,
  Clock,
  Heart,
  MessageCircle,
  Share2,
  Users,
} from "lucide-react";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { Link } from "react-router-dom";
import { fetchSocietyUpdates } from "../api/societyUpdate.api";
import { useToast } from "../context/ToastContext.jsx";

export default function SocietyUpdates() {
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState(null);
  const [error, setError] = useState("");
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
        const data = await fetchSocietyUpdates({ cursor, limit });
        const items = data?.updates || [];
        setUpdates((prev) => (replace ? items : [...prev, ...items]));
        setNextCursor(data?.nextCursor || null);
        setHasMore(
          typeof data?.hasMore === "boolean"
            ? data.hasMore
            : Boolean(data?.nextCursor)
        );
      } catch (err) {
        const msg =
          err?.response?.data?.message || err?.message || "Failed to load updates";
        setError(msg);
        addToast({ title: "Error", description: msg });
      } finally {
        loadingRef.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    setUpdates([]);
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
    <div className="space-y-8 max-w-6xl mx-auto w-full animate-fade-in-up">
      <div className="glass-panel border border-white/10 rounded-[2.5rem] shadow-[0_20px_40px_rgba(0,0,0,0.3)] p-6 sm:p-10 flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
        <div className="p-5 rounded-3xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shadow-[0_0_20px_rgba(79,70,229,0.3)] flex-shrink-0">
          <Megaphone size={36} className="animate-pulse" />
        </div>
        <div className="flex-1 space-y-2">
          <p className="text-xs font-black text-indigo-400 tracking-widest uppercase">
            Society Updates
          </p>
          <h1 className="text-4xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 tracking-tight">
            Clubs & societies feed
          </h1>
          <p className="text-lg text-indigo-200/80 font-medium">
            Stay updated with the latest society announcements.
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <Link to="/society-updates/new">
            <Button className="px-8 py-4 text-lg rounded-2xl shadow-[0_10px_25px_rgba(79,70,229,0.4)] hover:shadow-[0_15px_35px_rgba(79,70,229,0.6)] font-bold transition-all transform hover:-translate-y-1">
              Post update
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="glass-panel border border-white/5 rounded-3xl p-6 space-y-4 shadow-sm"
            >
              <div className="flex justify-between">
                <div className="h-5 w-1/3 bg-slate-700/50 rounded-full animate-pulse" />
                <div className="h-5 w-1/4 bg-slate-700/50 rounded-full animate-pulse" />
              </div>
              <div className="h-48 w-full bg-slate-700/50 rounded-2xl animate-pulse" />
              <div className="h-8 w-3/4 bg-slate-700/50 rounded-full animate-pulse" />
              <div className="flex gap-2">
                <div className="h-6 w-16 bg-slate-700/50 rounded-full animate-pulse" />
                <div className="h-6 w-16 bg-slate-700/50 rounded-full animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="glass-panel border border-red-500/30 rounded-[2rem] p-10 text-center bg-red-900/10 backdrop-blur-md">
          <p className="text-xl font-bold text-red-300">{error}</p>
        </div>
      ) : updates.length ? (
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {updates.map((u) => {
            const updateId = u.id || u._id;
            return (
              <Link
                key={updateId}
                to={`/society-updates/${updateId}`}
                className="block glass border border-white/5 rounded-[2rem] shadow-[0_10px_30px_rgba(0,0,0,0.15)] overflow-hidden hover:-translate-y-2 hover:shadow-[0_15px_40px_rgba(79,70,229,0.2)] transition-all duration-300 group"
              >
                <div className="p-6 flex items-center justify-between text-xs font-bold text-indigo-300/80 tracking-wide">
                  <span className="inline-flex items-center gap-2 bg-indigo-500/20 px-3 py-1.5 rounded-full border border-indigo-500/30 text-indigo-200">
                    <Users size={16} />{" "}
                    <span className="truncate max-w-[120px]">
                      {u.club || "Society"}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 opacity-80">
                    <Clock size={14} />{" "}
                    {new Date(u.createdAt).toLocaleDateString("en-IN", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                {u.imageUrl && (
                  <div className="w-full h-56 sm:h-64 overflow-hidden relative">
                    <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10" />
                    <img
                      src={u.imageUrl}
                      alt={u.title}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                )}
                <div className="p-6 sm:p-8 space-y-5">
                  <h3 className="text-xl sm:text-2xl font-black text-white leading-tight line-clamp-2">
                    {u.title}
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {u.tags?.map((t) => (
                      <Badge key={t} color="cyan">
                        #{t}
                      </Badge>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-white/10">
                    <div className="flex items-center gap-4 text-sm text-indigo-300 font-bold">
                      <span className="inline-flex items-center gap-2 hover:text-rose-300 transition-colors">
                        <Heart size={18} className="text-rose-400" />{" "}
                        {u.likesCount ?? 0}
                      </span>
                      <span className="inline-flex items-center gap-2 hover:text-indigo-100 transition-colors">
                        <MessageCircle size={18} /> {u.commentsCount ?? 0}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      className="p-2 min-h-0 h-auto rounded-xl hover:bg-white/10 text-gray-400 hover:text-white"
                      onClick={(e) => e.preventDefault()}
                    >
                      <Share2 size={18} />
                    </Button>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="glass-panel border border-white/5 border-dashed rounded-[2rem] p-16 text-center text-indigo-300/60 font-medium text-lg shadow-inner">
          No updates yet. Post the first one!
        </div>
      )}
      {updates.length > 0 && (
        <div className="py-6 flex items-center justify-center text-sm font-bold tracking-wide text-indigo-300 bg-indigo-900/20 backdrop-blur-sm rounded-full max-w-xs mx-auto border border-indigo-500/20">
          {loadingMore ? (
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-indigo-300 border-t-transparent rounded-full animate-spin" />{" "}
              Loading more...
            </span>
          ) : hasMore ? (
            "Scroll to load more"
          ) : (
            "No more updates"
          )}
        </div>
      )}
      <div ref={sentinelRef} />
    </div>
  );
}
