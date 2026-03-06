import React, { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { fetchBlog, likeBlog, commentOnBlog } from "../api/blog.api";
import { Button } from "../components/ui/Button";
import { Heart, MessageCircle, Share2, Clock, User } from "lucide-react";
import { Skeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/AuthContext.jsx";

export default function BlogDetail() {
  const { id } = useParams();
  const [blog, setBlog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [likes, setLikes] = useState(0);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const navigate = useNavigate();
  const { loggedIn } = useAuth();

  useEffect(() => {
    fetchBlog(id).then((data) => {
      setBlog(data?.blog);
      setLikes(data?.blog?.likesCount || 0);
      setComments(data?.blog?.comments || []);
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-32 bg-slate-700/50" />
        <Skeleton className="h-10 w-3/4 bg-slate-700/50" />
        <Skeleton className="h-[400px] w-full bg-slate-700/50" />
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="glass-panel rounded-3xl border border-white/5 shadow-lg p-10 text-center text-indigo-200">
        <p className="text-xl font-bold mb-4">Blog not found.</p>
        <div className="mt-4">
          <Button onClick={() => navigate(-1)} variant="soft" className="px-6 py-2">
            Go back
          </Button>
        </div>
      </div>
    );
  }

  const authorName =
    blog.authorName ||
    blog.author?.username ||
    blog.author?.email ||
    blog.author ||
    "Anonymous";

  const blogId = blog.id || blog._id;

  return (
    <div className="space-y-6 max-w-4xl mx-auto w-full animate-fade-in-up">
      <Link to="/blogs" className="inline-flex items-center gap-2 text-sm text-indigo-400 font-semibold hover:text-indigo-300 transition-colors">
        ← Back to blogs
      </Link>
      <div className="glass-panel rounded-[2rem] shadow-[0_15px_30px_rgba(0,0,0,0.3)] border border-white/10 p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between text-sm text-indigo-300/80 mb-4 gap-4">
          <span className="inline-flex items-center gap-2 bg-white/5 px-4 py-2 rounded-full border border-white/10 font-medium">
            <User size={16} /> {authorName}
          </span>
          <span className="inline-flex items-center gap-2 font-medium">
            <Clock size={16} />
            {new Date(blog.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-indigo-200 mb-5 leading-tight max-w-3xl">{blog.title}</h1>
        {blog.imageUrl && (
          <div className="mb-6 rounded-2xl overflow-hidden shadow-xl border border-white/10 relative group">
            <div className="absolute inset-0 bg-indigo-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none z-10" />
            <img
              src={blog.imageUrl}
              alt={blog.title}
              className="w-full h-[250px] sm:h-[350px] object-cover transition-transform duration-700 group-hover:scale-105"
              loading="lazy"
            />
          </div>
        )}
        <div className="prose prose-invert prose-base sm:prose-lg max-w-none whitespace-pre-line text-gray-300 font-light leading-relaxed">
          {blog.content}
        </div>
        <div className="flex flex-wrap items-center gap-4 mt-8 pt-5 border-t border-white/10">
          <Button
            variant="soft"
            className="flex-1 sm:flex-none justify-center rounded-2xl py-3 px-6 hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/30 transition-all group"
            onClick={async () => {
              if (!loggedIn) {
                navigate("/auth/login", { replace: true });
                return;
              }
              const res = await likeBlog(blogId);
              if (typeof res?.likesCount === "number") setLikes(res.likesCount);
            }}
          >
            <Heart size={20} className="group-hover:scale-110 transition-transform" /> <span className="ml-2 font-bold text-lg">{likes}</span>
          </Button>
          <Button variant="soft" className="flex-1 sm:flex-none justify-center rounded-2xl py-3 px-6 hover:bg-indigo-500/20 hover:text-indigo-300 hover:border-indigo-500/30 transition-all">
            <MessageCircle size={20} /> <span className="ml-2 font-bold text-lg">{comments.length || blog.commentsCount || 0}</span>
          </Button>
          <Button variant="ghost" className="flex-1 sm:flex-none justify-center rounded-2xl py-3 px-6 border border-white/10 hover:bg-white/10 transition-all" onClick={() => navigator.clipboard?.writeText(window.location.href)}>
            <Share2 size={20} /> <span className="ml-2 font-bold">Share</span>
          </Button>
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
            const res = await commentOnBlog(blogId, commentText.trim()).catch(() => null);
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
            className="w-full glass-input rounded-2xl px-5 py-4 text-white placeholder-gray-500 resize-y focus:ring-2 focus:ring-indigo-500/50"
          />
          <div className="flex justify-end">
            <Button type="submit" className="px-8 py-3 rounded-xl shadow-lg shadow-indigo-500/30">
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
              <p className="text-lg text-indigo-300/60 font-medium">No comments yet. Be the first to start the conversation!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
