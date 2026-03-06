import React, { useEffect, useRef, useState } from "react";
import { Button } from "../components/ui/Button";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { socket } from "../lib/socket";

export default function RandomChat() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const isMatchingRef = useRef(false);

  useEffect(() => {
    if (!socket.connected) socket.connect();

    const handleMatched = ({ roomId, persona, avatar }) => {
      if (!isMatchingRef.current) return;
      isMatchingRef.current = false;
      setLoading(false);
      setError("");
      navigate(`/chat/${roomId}`, {
        state: { isRandom: true, persona, avatar },
      });
    };

    const handleConnectError = () => {
      isMatchingRef.current = false;
      setLoading(false);
      setError("Unable to connect. Please login again and retry.");
    };

    socket.off("matched", handleMatched);
    socket.off("connect_error", handleConnectError);

    socket.on("matched", handleMatched);
    socket.on("connect_error", handleConnectError);

    return () => {
      if (isMatchingRef.current) socket.emit("cancelRandomChat");
      socket.off("matched", handleMatched);
      socket.off("connect_error", handleConnectError);
    };
  }, [navigate]);

  const handleStart = () => {
    setLoading(true);
    setError("");
    isMatchingRef.current = true;
    socket.emit("randomChat");
  };

  const handleCancel = () => {
    isMatchingRef.current = false;
    setLoading(false);
    socket.emit("cancelRandomChat");
  };

  return (
    <div className="glass-panel border border-white/10 rounded-[2.5rem] shadow-[0_20px_40px_rgba(0,0,0,0.3)] p-8 sm:p-12 space-y-6 max-w-3xl mx-auto mt-8 animate-fade-in-up">
      <h1 className="text-4xl sm:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400 tracking-tight">Random Chat</h1>
      <p className="text-lg text-indigo-200/90 font-medium leading-relaxed">
        You’ll be paired with an anonymous campus persona. Be kind. Don’t share personal info. You can block anytime.
      </p>
      <div className="glass border border-white/5 rounded-2xl p-6 sm:p-8 space-y-4 shadow-inner bg-white/5">
        <h3 className="text-xl font-bold text-white mb-4">Ground Rules:</h3>
        <ol className="list-decimal list-inside space-y-3 text-gray-300 font-medium">
          <li className="pl-2">Chats are anonymous personas.</li>
          <li className="pl-2">Use icebreakers if you get stuck.</li>
          <li className="pl-2">Block ends the chat instantly.</li>
        </ol>
      </div>
      <div className="flex flex-wrap items-center gap-4 pt-6">
        <Button onClick={handleStart} disabled={loading} className="w-full sm:w-auto py-4 sm:px-10 text-lg rounded-2xl shadow-[0_10px_30px_rgba(79,70,229,0.3)] hover:shadow-[0_15px_40px_rgba(79,70,229,0.5)] transition-shadow">
          {loading ? <><Loader2 className="animate-spin mr-2" size={20} /> Matching you with someone...</> : "Start Random Chat"}
        </Button>
        {loading ? (
          <Button variant="ghost" onClick={handleCancel} className="w-full sm:w-auto py-4 sm:px-8 text-lg rounded-2xl border border-rose-500/30 text-rose-300 hover:bg-rose-500/20">
            Cancel
          </Button>
        ) : null}
      </div>
      {error ? (
        <div className="p-4 rounded-xl bg-orange-500/20 border border-orange-500/30 text-orange-200 font-medium animate-fade-in">
          {error}
        </div>
      ) : null}
    </div>
  );
}
