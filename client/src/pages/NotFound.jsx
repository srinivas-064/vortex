import React from "react";
import { Link } from "react-router-dom";
import { Button } from "../components/ui/Button";

export default function NotFound() {
  return (
    <div className="text-center space-y-6 glass-panel border border-white/5 rounded-[2.5rem] shadow-[0_20px_40px_rgba(0,0,0,0.3)] p-12 max-w-lg mx-auto mt-20 animate-fade-in-up">
      <h1 className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white to-gray-400">404</h1>
      <p className="text-lg text-indigo-200/80 font-medium">Lost in the void? This page doesn't exist.</p>
      <div className="pt-4">
        <Button as={Link} to="/" className="px-8 py-3 text-lg rounded-xl shadow-[0_8px_20px_rgba(79,70,229,0.3)]">
          Go Home
        </Button>
      </div>
    </div>
  );
}
