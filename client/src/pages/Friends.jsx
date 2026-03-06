import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchFriends } from "../api/friend.api";
import { startFriendChat } from "../api/chat.api";
import { Button } from "../components/ui/Button";
import { useToast } from "../context/ToastContext";

export default function Friends() {
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState(null);
  const navigate = useNavigate();
  const { addToast } = useToast();

  useEffect(() => {
    fetchFriends()
      .then((data) => setFriends(data || []))
      .catch((err) => {
        addToast({ title: "Error", description: err?.message || "Failed to load friends" });
        setFriends([]);
      })
      .finally(() => setLoading(false));
  }, [addToast]);

  const handleChat = async (friend) => {
    const friendId = friend?._id || friend?.id;
    if (!friendId) return;
    try {
      setWorkingId(friendId);
      const res = await startFriendChat(friendId);
      navigate(`/chat/${res.chatId}`);
    } catch (err) {
      addToast({ title: "Error", description: err?.message || "Unable to start chat" });
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-indigo-400 uppercase tracking-widest">Friends</p>
        <h1 className="text-3xl font-black text-white">Your friends</h1>
      </div>

      {loading ? (
        <div className="glass border border-white/10 rounded-2xl p-6 text-indigo-200/60 font-medium">Loading friends...</div>
      ) : friends.length ? (
        <div className="grid gap-4">
          {friends.map((f) => {
            const id = f._id || f.id;
            const name = f.username || f.name || f.email || "Friend";
            const avatar =
              f.profilePic ||
              f.avatar ||
              "https://api.dicebear.com/9.x/bottts/svg?seed=ChatWeb";
            return (
              <div key={id} className="glass border border-white/10 rounded-2xl p-4 flex items-center gap-4 hover:bg-white/5 transition-colors">
                <img src={avatar} alt={name} className="w-12 h-12 rounded-full object-cover border border-white/10" />
                <div className="flex-1">
                  <div className="font-bold text-gray-100">{name}</div>
                  <div className="text-sm font-medium text-indigo-300/80">{f.email}</div>
                </div>
                <Button
                  variant="soft"
                  onClick={() => handleChat(f)}
                  disabled={workingId === id}
                >
                  Chat
                </Button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="glass border border-white/10 border-dashed rounded-2xl p-6 text-center text-indigo-300/60 font-medium">
          No friends yet.
        </div>
      )}
    </div>
  );
}
