import React from "react";
import { Link } from "react-router-dom";
import { Badge } from "../ui/Badge";
import { Clock, MessageCircle, Heart } from "lucide-react";

export function ConfessionCard({ confession }) {
  const authorName =
    confession.authorName ||
    confession.author?.username ||
    confession.author?.email ||
    confession.author ||
    "Anonymous";

  return (
    <Link
      to={`/confessions/${confession.id || confession._id || ""}`}
      className="block glass border border-white/5 rounded-[2rem] shadow-sm p-6 hover:-translate-y-2 hover:shadow-[0_15px_30px_rgba(244,63,94,0.15)] transition-all duration-300"
    >
      <div className="flex items-center justify-between text-xs text-indigo-300/80 font-medium mb-4">
        <div className="flex items-center gap-3 bg-white/5 px-3 py-1.5 rounded-full border border-white/10">
          <span className="text-base leading-none">{confession.mood || "🥲"}</span>
          <span>{authorName}</span>
        </div>
        <span className="inline-flex items-center gap-1.5 opacity-80">
          <Clock size={14} />
          {new Date(confession.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
        </span>
      </div>
      <h3 className="text-xl font-bold text-gray-100 mb-3 leading-tight">{confession.title}</h3>
      <p className="text-sm font-light text-gray-300 line-clamp-2 mb-4 leading-relaxed">{confession.content}</p>
      <div className="flex flex-wrap gap-2 mb-4">
        {confession.tags?.map((tag) => (
          <Badge key={tag} color="teal">#{tag}</Badge>
        ))}
      </div>
      <div className="flex items-center gap-4 text-sm text-indigo-300/80 font-medium pt-3 border-t border-white/5">
        <span className="inline-flex items-center gap-1.5 hover:text-rose-300 transition-colors cursor-pointer">
          <Heart size={16} /> {confession.likesCount ?? confession.likes?.length ?? 0}
        </span>
        <span className="inline-flex items-center gap-1.5 hover:text-indigo-200 transition-colors cursor-pointer">
          <MessageCircle size={16} /> {confession.commentsCount ?? confession.comments?.length ?? 0}
        </span>
      </div>
    </Link>
  );
}
