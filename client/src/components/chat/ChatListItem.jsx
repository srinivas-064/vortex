import React from "react";
import { Link } from "react-router-dom";

export function ChatListItem({ chat }) {
  return (
    <Link
      to={`/chat/${chat.id}`}
      className="flex items-center gap-4 p-4 glass border border-white/5 rounded-2xl shadow-sm hover:-translate-y-1 hover:shadow-lg hover:bg-white/5 transition-all duration-300"
    >
      <img
        src={chat.avatar}
        alt={chat.persona}
        className="w-14 h-14 rounded-full object-cover shadow-[0_4px_10px_rgba(0,0,0,0.3)] border border-white/10"
        loading="lazy"
      />
      <div className="flex-1">
        <div className="flex items-center justify-between text-sm text-indigo-300/80 mb-1">
          <span className="text-base font-bold text-gray-100 flex items-center gap-2">
            {chat.persona}
            {chat.unread ? <span className="inline-block h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse" /> : null}
          </span>
          <span className="text-xs font-medium">{new Date(chat.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        </div>
        <p className="text-sm font-light text-gray-300 line-clamp-1">{chat.lastMessage}</p>
      </div>
    </Link>
  );
}
