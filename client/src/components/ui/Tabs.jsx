import React from "react";

export function Tabs({ value, onChange, options = [], className = "" }) {
  return (
    <div className={`inline-flex rounded-full border border-white/10 bg-white/5 backdrop-blur-md p-1.5 shadow-inner ${className}`}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange?.(opt.value)}
            className={`px-5 py-2.5 rounded-full text-sm font-bold transition-all duration-300 ${
              active ? "bg-indigo-600 shadow-[0_4px_12px_rgba(79,70,229,0.4)] text-white" : "text-gray-400 hover:text-gray-200 hover:bg-white/10"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
