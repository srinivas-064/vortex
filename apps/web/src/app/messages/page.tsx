'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

type Conversation = {
  id: string;
  otherUser: { id: string; pseudonym: string };
  lastMessage: { body: string; createdAt: string; isMine: boolean } | null;
  unread: number;
};

function timeAgo(dateStr: string) {
  const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (seconds < 60) return 'now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.floor(hours / 24)}d`;
}

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/messages')
      .then((r) => r.json())
      .then(setConversations)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="pb-20 lg:pb-0">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-xl font-bold">Messages</h1>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border p-4 animate-pulse">
              <div className="h-10 w-10 rounded-full bg-muted" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-24 rounded bg-muted" />
                <div className="h-3 w-48 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : conversations.length === 0 ? (
        <div className="rounded-xl border bg-card p-12 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary-muted text-2xl">
            ✉️
          </div>
          <h2 className="font-semibold">No messages yet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Follow someone and start a conversation!
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => (
            <Link
              key={conv.id}
              href={`/messages/${conv.id}`}
              className="group flex items-center gap-3 rounded-xl border bg-card p-4 transition-all duration-200 hover:border-primary/20 hover:shadow-sm"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground transition-transform duration-200 group-hover:scale-105">
                {conv.otherUser.pseudonym.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{conv.otherUser.pseudonym}</span>
                  {conv.lastMessage && (
                    <span className="text-[11px] text-muted-foreground">
                      {timeAgo(conv.lastMessage.createdAt)}
                    </span>
                  )}
                </div>
                {conv.lastMessage && (
                  <p className="text-xs text-muted-foreground truncate">
                    {conv.lastMessage.isMine && <span className="text-muted-foreground">You: </span>}
                    {conv.lastMessage.body}
                  </p>
                )}
              </div>
              {conv.unread > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10px] font-bold text-primary-foreground">
                  {conv.unread}
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
