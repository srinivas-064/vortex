import React from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";

export default function Home() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] items-center animate-fade-in-up mt-8">
      <div className="space-y-6">
        <p className="inline-block px-4 py-1.5 rounded-full text-sm font-semibold text-indigo-300 bg-indigo-900/40 border border-indigo-500/30 uppercase tracking-wider backdrop-blur-sm">
          Welcome to Vortex
        </p>
        <h1 className="text-5xl md:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-indigo-200 to-indigo-400 leading-tight">
          A secure corner for KGPians to blog, confess, and chat anonymously.
        </h1>
        <p className="text-lg text-indigo-100/80 max-w-2xl font-light">
          Share stories, drop confessions, or meet a random persona. Experience lightning-fast, premium real-time chatting without limits.
        </p>
        <div className="flex flex-wrap gap-4 pt-4">
          <Button as={Link} to="/blogs" className="px-8 py-3 text-lg">
            Explore Blogs
          </Button>
          <Button variant="ghost" as={Link} to="/confessions" className="px-8 py-3 text-lg">
            Confessions
          </Button>
          <Button variant="soft" as={Link} to="/random-chat" className="px-8 py-3 text-lg">
            Random Chat
          </Button>
        </div>
      </div>
      
      <div className="glass-panel p-8 space-y-6 relative transform transition hover:-translate-y-2 hover:shadow-[0_20px_40px_rgba(99,102,241,0.2)] duration-500 rounded-[2rem]">
        {/* Decorative elements */}
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-4">
            <div className="relative">
              <img
                src="https://api.dicebear.com/9.x/bottts/svg?seed=MintPanda"
                alt="Mint Panda"
                className="w-14 h-14 rounded-full bg-indigo-900/50 p-1 border border-indigo-500/30 shadow-lg"
              />
              <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-slate-900 bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
            </div>
            <div>
              <div className="text-base font-bold text-white tracking-wide">Random Chat</div>
              <div className="text-sm text-indigo-300/80">Matched with Mint Panda</div>
            </div>
          </div>
          <span className="text-xs font-bold text-indigo-300 bg-indigo-900/50 border border-indigo-500/30 px-3 py-1.5 rounded-full shadow-inner">
            Anonymous
          </span>
        </div>

        <div className="glass rounded-2xl p-5 space-y-4 shadow-inner custom-scrollbar h-64 overflow-hidden">
          <div className="flex animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            <div className="max-w-[75%] bg-gray-800/60 border border-gray-600/30 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-gray-100 shadow-md backdrop-blur-md">
              Hey! You around the library today?
            </div>
          </div>
          <div className="flex justify-end animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            <div className="max-w-[75%] bg-indigo-600/80 border border-indigo-400/30 rounded-2xl rounded-tr-sm px-4 py-3 text-sm text-white shadow-md backdrop-blur-md">
              Yup. Heading there after 6.
            </div>
          </div>
          <div className="flex animate-fade-in-up" style={{ animationDelay: '0.5s' }}>
            <div className="max-w-[75%] bg-gray-800/60 border border-gray-600/30 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-gray-100 shadow-md backdrop-blur-md">
              Nice. Want to grab chai?
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 glass border border-white/10 rounded-full px-5 py-3 shadow-lg">
          <div className="h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)] animate-pulse" />
          <div className="text-sm text-gray-400 flex-1 font-medium">Type a message…</div>
          <div className="text-sm font-bold text-indigo-400 hover:text-indigo-300 cursor-pointer transition-colors px-2">Send</div>
        </div>
      </div>
    </div>
  );
}
