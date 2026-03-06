import React from "react";

export function Card({ className = "", children }) {
  return (
    <div className={`glass-panel border border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.12)] rounded-[2rem] p-6 hover:shadow-[0_15px_40px_rgba(0,0,0,0.2)] transition-shadow duration-300 ${className}`}>
      {children}
    </div>
  );
}
