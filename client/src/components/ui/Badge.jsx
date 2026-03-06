import React from "react";

export function Badge({ children, color = "cyan", className = "" }) {
  const colors = {
    cyan: "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30",
    teal: "bg-teal-500/20 text-teal-300 border border-teal-500/30",
    rose: "bg-rose-500/20 text-rose-300 border border-rose-500/30",
    gray: "bg-gray-500/20 text-gray-300 border border-gray-500/30",
  };
  return (
    <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold tracking-wide backdrop-blur-md ${colors[color] || colors.cyan} ${className}`}>
      {children}
    </span>
  );
}
