import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Heart, MessageCircle, Share2, Clock, Users } from "lucide-react";
import { fetchSocietyUpdate, likeSocietyUpdate, commentOnSocietyUpdate } from "../api/societyUpdate.api";
import { Button } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import { Skeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext.jsx";

export default function SocietyUpdateDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { loggedIn, user } = useAuth();
  const [update, setUpdate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");

  useEffect(() => {
    fetchSocietyUpdate(id).then((data) => {
      const fetched = data?.update;
      setUpdate(fetched);
      setLikes(fetched?.likesCount || 0);
      setComments(fetched?.comments || []);
      if (user?.id && Array.isArray(fetched?.likes)) {
        setLiked(fetched.likes.some((uid) => uid.toString() === user.id.toString()));
      }
      setLoading(false);
    });
  }, [id, user?.id]);

  if (loading) {
    return (
      <div className="space-y-6 max-w-3xl mx-auto w-full animate-pulse">
        <div className="h-6 w-32 bg-slate-800/50 rounded-lg" />
        <div className="glass-panel border border-white/5 rounded-[2rem] p-6 space-y-4">
          <div className="h-10 w-3/4 bg-slate-800/50 rounded-xl" />
          <div className="h-96 w-full bg-slate-800/50 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!update) {
    return (
      <div className="glass-panel border border-white/10 shadow-[0_20px_40px_rgba(0,0,0,0.3)] rounded-[2rem] p-12 text-center max-w-lg mx-auto mt-10 animate-fade-in-up">
        <p className="text-xl font-bold text-indigo-200 mb-6">Update not found.</p>
        <Button onClick={() => navigate(-1)} className="px-8 py-3 shadow-lg shadow-indigo-500/20">
          Go back
        </Button>
      </div>
    );
  }

  const updateId = update.id || update._id;

  return (
    <div className="space-y-6 max-w-3xl mx-auto w-full animate-fade-in-up">
      <Link to="/society-updates" className="inline-flex items-center gap-2 text-sm font-bold text-indigo-300 hover:text-white transition-colors bg-white/5 px-4 py-2 rounded-full border border-white/10 hover:bg-white/10">
        &larr; Back to updates
      </Link>
      
      <div className="glass-panel rounded-[2rem] shadow-[0_15px_30px_rgba(0,0,0,0.3)] border border-white/10 p-5 sm:p-8 relative overflow-hidden">
        {/* Decorative background blur */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none -translate-y-1/2 translate-x-1/3" />
        
        <div className="flex flex-wrap items-center justify-between text-sm font-bold text-indigo-300/80 mb-4 gap-4 relative z-10">
          <span className="inline-flex items-center gap-2 bg-indigo-500/20 px-4 py-2 rounded-full border border-indigo-500/30 text-indigo-200">
            <Users size={18} /> {update.club || "Society"}
          </span>
          <span className="inline-flex items-center gap-2 bg-white/5 px-4 py-2 rounded-full border border-white/10">
            <Clock size={16} />
            {new Date(update.createdAt).toLocaleDateString("en-IN", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
        
        <h1 className="text-2xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-300 mb-4 leading-tight relative z-10">{update.title}</h1>
        
        {update.imageUrl && (
          <div className="mb-6 rounded-2xl overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.3)] relative z-10 border border-white/10 group">
            <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            <img src={update.imageUrl} alt={update.title} className="w-full h-[250px] sm:h-[350px] object-cover transition-transform duration-700 group-hover:scale-105" loading="lazy" />
          </div>
        )}
        
        <div className="flex flex-wrap gap-2 mb-6 relative z-10">
          {update.tags?.map((t) => (
            <Badge key={t} color="cyan" className="px-4 py-1.5 text-sm shadow-sm">#{t}</Badge>
          ))}
        </div>
        
        <div className="flex items-center gap-4 mt-4 pt-4 border-t border-white/10 relative z-10">
          <Button
            variant="ghost"
            className={`px-5 py-2.5 rounded-xl border transition-all duration-300 ${liked ? "text-rose-400 border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20" : "text-gray-300 border-white/10 hover:bg-white/10 hover:text-white"}`}
            onClick={async () => {
              if (!loggedIn) {
                navigate("/auth/login", { replace: true });
                return;
              }
              const res = await likeSocietyUpdate(updateId);
              if (typeof res?.likesCount === "number") setLikes(res.likesCount);
              if (typeof res?.liked === "boolean") setLiked(res.liked);
            }}
          >
            <Heart size={20} className={liked ? "fill-current" : ""} /> <span className="text-lg font-bold">{likes}</span>
          </Button>
          <Button variant="ghost" className="px-5 py-2.5 rounded-xl border border-white/10 text-gray-300 hover:bg-white/10 hover:text-white transition-all duration-300">
            <MessageCircle size={20} /> <span className="text-lg font-bold">{comments.length || update.commentsCount || 0}</span>
          </Button>
          <Button variant="ghost" className="px-5 py-2.5 rounded-xl border border-white/10 text-gray-300 hover:bg-white/10 hover:text-white ml-auto transition-all duration-300" onClick={() => navigator.clipboard?.writeText(window.location.href)}>
            <Share2 size={18} className="mr-2" /> Share
          </Button>
        </div>
      </div>

      <div className="glass-panel rounded-[1.5rem] shadow-[0_15px_30px_rgba(0,0,0,0.3)] border border-white/10 p-5 sm:p-8 space-y-6 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
        <h2 className="text-2xl font-black text-white flex items-center gap-3 tracking-wide">
          <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            <MessageCircle size={22} />
          </div>
          Comments <span className="text-indigo-300 ml-1">({comments.length})</span>
        </h2>
        <form
          className="bg-white/5 border border-white/10 rounded-2xl p-2 flex flex-col focus-within:ring-2 focus-within:ring-indigo-500/50 focus-within:border-indigo-500/30 transition-all duration-300 shadow-inner"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!loggedIn) {
              navigate("/auth/login", { replace: true });
              return;
            }
            if (!commentText.trim()) return;
            const res = await commentOnSocietyUpdate(updateId, commentText.trim()).catch(() => null);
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
            className="w-full bg-transparent border-0 px-4 py-3 focus:outline-none focus:ring-0 text-white placeholder-gray-500 resize-none"
          />
          <div className="flex justify-end p-2 border-t border-white/5">
             <Button type="submit" className="px-6 py-2.5 rounded-xl shadow-lg shadow-indigo-500/30" disabled={!commentText.trim()}>
              Post
            </Button>
          </div>
        </form>
        <div className="space-y-4">
          {comments.map((c) => (
            <div key={c.id || c._id} className="glass border border-white/5 rounded-2xl p-5 hover:bg-white/5 transition-colors">
              <div className="text-sm font-bold text-indigo-300 mb-2 flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-200">
                  {(c.authorName || c.author?.username || c.author?.email || "A").charAt(0).toUpperCase()}
                </div>
                {c.authorName || c.author?.username || c.author?.email || "Anonymous"}
              </div>
              <p className="text-base text-gray-300 whitespace-pre-line leading-relaxed pl-10">{c.text}</p>
            </div>
          ))}
          {comments.length === 0 && (
            <div className="text-center py-8 glass border border-white/5 border-dashed rounded-2xl text-indigo-300/60 font-medium">
              No comments yet. Be the first to start the discussion!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
