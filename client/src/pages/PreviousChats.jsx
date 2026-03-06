import React, { useEffect, useState } from "react";
import { getPreviousChats, getRandomChats } from "../api/chat.api";
import { ChatListItem } from "../components/chat/ChatListItem";
import { Skeleton } from "../components/ui/Skeleton";

export default function PreviousChats() {
  const [friendChats, setFriendChats] = useState([]);
  const [randomChats, setRandomChats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getPreviousChats(), getRandomChats()]).then(([friends, randoms]) => {
      setFriendChats(friends || []);
      setRandomChats(randoms || []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-indigo-400 uppercase tracking-widest">Chats</p>
        <h1 className="text-3xl font-black text-white">Your conversations</h1>
      </div>
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-indigo-200">Friends</h2>
            {friendChats.length ? (
              <div className="grid gap-3">
                {friendChats.map((c) => <ChatListItem key={c.id} chat={c} />)}
              </div>
            ) : (
              <div className="glass border border-white/10 border-dashed rounded-2xl p-6 text-center text-indigo-300/60 font-medium">
                No friend chats yet.
              </div>
            )}
          </div>
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-indigo-200">Random</h2>
            {randomChats.length ? (
              <div className="grid gap-3">
                {randomChats.map((c) => <ChatListItem key={c.id} chat={c} />)}
              </div>
            ) : (
              <div className="glass border border-white/10 border-dashed rounded-2xl p-6 text-center text-indigo-300/60 font-medium">
                No random chats yet.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
