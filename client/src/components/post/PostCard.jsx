import React from "react";
import { Heart, MessageCircle, Clock, User } from "lucide-react";
import { Link } from "react-router-dom";
import { Badge } from "../ui/Badge";

export function PostCard({ post }) {
  const authorName =
    post.authorName ||
    post.author?.username ||
    post.author?.email ||
    post.author ||
    "Anonymous";

  return (
    <Link
      to={`/blogs/${post.id || post._id}`}
      className="block glass border border-white/5 rounded-[2rem] shadow-sm overflow-hidden hover:-translate-y-2 hover:shadow-[0_15px_30px_rgba(99,102,241,0.2)] transition-all duration-300"
    >
      {post.imageUrl && (
        <div className="h-48 w-full overflow-hidden">
          <img
            src={post.imageUrl}
            alt={post.title}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </div>
      )}
      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between text-xs text-indigo-300/80 font-medium">
          <span className="inline-flex items-center gap-2 bg-white/5 px-2 py-1 rounded-full border border-white/10">
            <User size={14} /> {authorName}
          </span>
          <span className="inline-flex items-center gap-2">
            <Clock size={14} /> {new Date(post.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
          </span>
        </div>
        <h3 className="text-xl font-bold text-gray-100 line-clamp-2 leading-tight">{post.title}</h3>
        <div className="flex flex-wrap gap-2">
          {post.tags?.map((tag) => (
            <Badge key={tag}>#{tag}</Badge>
          ))}
        </div>
        <div className="flex items-center gap-4 text-sm text-indigo-300/80 font-medium pt-2 border-t border-white/5">
          <span className="inline-flex items-center gap-1.5 hover:text-indigo-200 transition-colors"><Heart size={16} /> {post.likesCount ?? post.likes?.length ?? 0}</span>
          <span className="inline-flex items-center gap-1.5 hover:text-indigo-200 transition-colors"><MessageCircle size={16} /> {post.commentsCount ?? 0}</span>
        </div>
      </div>
    </Link>
  );
}
