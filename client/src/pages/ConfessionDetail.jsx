import React, { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { fetchConfession, likeConfession, commentOnConfession } from "../api/confession.api";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Heart, MessageCircle, Share2 } from "lucide-react";
import { Skeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext.jsx";

export default function ConfessionDetail() {
  const { id } = useParams();
  const [confession, setConfession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const navigate = useNavigate();
  const { loggedIn, user } = useAuth();
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(0);

  useEffect(() => {
    fetchConfession(id).then((data) => {
      setConfession(data?.confession);
      const baseLikes = data?.confession?.likesCount || 0;
      setLikes(baseLikes);
      if (user?.id && Array.isArray(data?.confession?.likes)) {
        setLiked(data.confession.likes.some((uid) => uid.toString() === user.id.toString()));
      }
      setComments(data?.confession?.comments || []);
      setLoading(false);
    });
  }, [id, user?.id]);

  if (loading) return <Skeleton className="h-64 w-full bg-slate-700/50 rounded-2xl animate-pulse" />;
  if (!confession)
    return (
      <div className="glass-panel p-10 rounded-[2rem] border border-white/5 text-center text-indigo-200">
        <p className="text-xl font-bold mb-4">Confession not found.</p>
        <div className="mt-4">
          <Button variant="soft" onClick={() => navigate(-1)} className="px-6 py-2">
            Go back
          </Button>
        </div>
      </div>
    );

  const confessionId = confession.id || confession._id;
  const authorName =
    confession.authorName ||
    confession.author?.username ||
    confession.author?.email ||
    confession.author ||
    "Anonymous";

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in-up">
      <Link to="/confessions" className="inline-flex items-center gap-2 text-sm text-rose-400 font-semibold hover:text-rose-300 transition-colors">
        ← Back to confessions
      </Link>
      <div className="glass-panel rounded-[2rem] shadow-[0_15px_30px_rgba(0,0,0,0.3)] border border-white/10 p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between text-sm text-indigo-300/80 mb-4 gap-4">
          <div className="flex items-center gap-3 bg-white/5 px-4 py-2 rounded-full border border-white/10 font-medium">
            <span className="text-xl leading-none">{confession.mood}</span>
            <span>{authorName}</span>
          </div>
          <span className="inline-flex items-center gap-2 font-medium">
            {new Date(confession.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-rose-200 mb-5 leading-tight max-w-3xl">{confession.title}</h1>
        <div className="flex flex-wrap gap-2 mb-6">
          {confession.tags?.map((t) => (
            <Badge key={t} color="teal">#{t}</Badge>
          ))}
        </div>
        <p className="text-base sm:text-lg text-gray-300 whitespace-pre-line mb-8 font-light leading-relaxed">{confession.content}</p>
        <div className="flex flex-wrap items-center gap-4 pt-5 border-t border-white/10">
          <Button
            variant="soft"
            className={`flex-1 sm:flex-none justify-center rounded-2xl py-3 px-6 hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/30 transition-all group ${liked ? "bg-rose-500/20 text-rose-300 border border-rose-500/30" : ""}`}
            onClick={async () => {
              if (!loggedIn) {
                navigate("/auth/login", { replace: true });
                return;
              }
              const res = await likeConfession(confessionId);
              if (typeof res?.likesCount === "number") setLikes(res.likesCount);
              if (typeof res?.liked === "boolean") setLiked(res.liked);
            }}
          >
            <Heart size={20} className={liked ? "fill-current" : "group-hover:scale-110 transition-transform"} /> 
            <span className="ml-2 font-bold text-lg">{likes}</span>
          </Button>
          <Button variant="soft" className="flex-1 sm:flex-none justify-center rounded-2xl py-3 px-6 hover:bg-indigo-500/20 hover:text-indigo-300 hover:border-indigo-500/30 transition-all">
            <MessageCircle size={20} /> <span className="ml-2 font-bold text-lg">{comments.length || confession.commentsCount || 0}</span>
          </Button>
          <Button variant="ghost" className="flex-1 sm:flex-none justify-center rounded-2xl py-3 px-6 border border-white/10 hover:bg-white/10 transition-all" onClick={() => navigator.clipboard?.writeText(window.location.href)}>
            <Share2 size={20} /> <span className="ml-2 font-bold">Share</span>
          </Button>
          {confession.allowDMs && (
            <Button variant="primary" className="w-full sm:w-auto mt-2 sm:mt-0 px-8 py-3 rounded-2xl shadow-lg shadow-indigo-500/30" onClick={() => navigate(`/chat/${id}`)}>
              Message anonymously
            </Button>
          )}
        </div>
      </div>

      <div className="glass-panel rounded-[1.5rem] shadow-[0_15px_30px_rgba(0,0,0,0.2)] border border-white/5 p-5 sm:p-8 space-y-6">
        <h2 className="text-2xl font-black text-white flex items-center gap-3">
          <MessageCircle size={24} className="text-indigo-400" /> Comments <span className="text-indigo-400/80">({comments.length})</span>
        </h2>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!loggedIn) {
              navigate("/auth/login", { replace: true });
              return;
            }
            if (!commentText.trim()) return;
            const res = await commentOnConfession(confessionId, commentText.trim()).catch(() => null);
            const fresh = res?.comment || { id: crypto.randomUUID(), text: commentText.trim(), authorName: "You" };
            setComments((prev) => [...prev, fresh]);
            setCommentText("");
          }}
        >
          <textarea
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            rows={3}
            placeholder="Add your comment..."
            className="w-full glass-input rounded-2xl px-5 py-4 text-white placeholder-gray-500 resize-y focus:ring-2 focus:ring-rose-500/50"
          />
          <div className="flex justify-end">
            <Button type="submit" className="px-8 py-3 rounded-xl shadow-lg shadow-rose-500/30">
              Post Comment
            </Button>
          </div>
        </form>
        
        <div className="space-y-4 mt-8 pt-6 border-t border-white/10">
          {comments.map((c) => (
            <div key={c.id || c._id} className="glass rounded-2xl px-6 py-5 border border-white/5 hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold text-sm">
                  {(c.authorName || c.author?.username || c.author?.email || "A")[0].toUpperCase()}
                </div>
                <div className="text-sm font-bold text-gray-200 tracking-wide">
                  {c.authorName || c.author?.username || c.author?.email || "Anonymous"}
                </div>
              </div>
              <p className="text-sm sm:text-base text-gray-300 whitespace-pre-line pl-11">{c.text}</p>
            </div>
          ))}
          {comments.length === 0 && (
            <div className="text-center py-10 glass border border-white/5 rounded-2xl border-dashed">
              <p className="text-lg text-indigo-300/60 font-medium">No comments yet. Share your thoughts!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
