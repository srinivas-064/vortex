import React, { useEffect, useState } from "react";
import { fetchFriendRequests, respondToFriendRequest } from "../api/friend.api";
import { Button } from "../components/ui/Button";

export default function FriendRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFriendRequests()
      .then(setRequests)
      .finally(() => setLoading(false));
  }, []);

  const update = async (id, action) => {
    await respondToFriendRequest(id, action);
    fetchFriendRequests().then(setRequests);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in-up">
      <h1 className="text-3xl font-black text-white tracking-tight">Friend requests</h1>
      {loading ? (
        <div className="glass-panel border border-white/10 rounded-[2rem] p-10 text-indigo-300/60 text-center font-medium">
          Loading requests...
        </div>
      ) : requests.length === 0 && (
        <div className="glass-panel border border-white/10 rounded-[2rem] p-10 text-indigo-300/60 text-center font-medium">No requests yet.</div>
      )}
      {!loading && requests.map((r) => {
        const requestId = r.id || r._id;
        const from =
          r.fromUser ||
          r.sender ||
          r.user ||
          r.from ||
          {};
        const name =
          from.name ||
          from.username ||
          from.email ||
          r.fromName ||
          r.targetName ||
          "User";
        return (
        <div
          key={requestId}
          className="glass border border-white/5 rounded-2xl p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between shadow-[0_8px_30px_rgba(0,0,0,0.12)] hover:bg-white/5 hover:-translate-y-1 transition-all duration-300"
        >
          <div className="space-y-1">
            <p className="font-bold text-gray-100 text-lg leading-tight">{name}</p>
            <p className="text-sm font-semibold text-indigo-300/80 capitalize bg-indigo-500/20 inline-block px-3 py-1 rounded-full border border-indigo-500/30">Status: {r.status}</p>
          </div>
          {r.status === "pending" ? (
            <div className="flex gap-3 w-full sm:w-auto">
              <Button variant="soft" onClick={() => update(requestId, "accept")} className="flex-1 sm:flex-none justify-center shadow-lg shadow-indigo-500/20">Accept</Button>
              <Button variant="ghost" onClick={() => update(requestId, "reject")} className="flex-1 sm:flex-none justify-center hover:bg-rose-500/20 hover:text-rose-300">Decline</Button>
            </div>
          ) : (
            <span className="text-sm font-bold text-gray-400 capitalize px-4 py-2 bg-white/5 rounded-xl border border-white/10">{r.status}</span>
          )}
        </div>
        );
      })}
    </div>
  );
}
