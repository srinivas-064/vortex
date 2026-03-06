import React from "react";

const variants = {
  primary: "glass-button",
  ghost: "bg-transparent text-gray-300 border border-gray-600 hover:bg-gray-800",
  soft: "glass text-indigo-300 hover:text-indigo-200 hover:bg-opacity-60",
  danger: "bg-red-900/40 text-red-200 border border-red-500/30 hover:bg-red-900/60",
};

export function Button({ variant = "primary", className = "", children, as: Element = "button", ...props }) {
  return React.createElement(
    Element,
    {
      className: `inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl font-semibold transition-all duration-300 shadow-sm ${
        variants[variant] || variants.primary
      } ${className}`,
      ...props,
    },
    children
  );
}
