import React from "react";

export function Skeleton({ className = "h-4" }) {
  return <div className={`animate-pulse bg-slate-800/50 rounded-lg ${className}`} />;
}
