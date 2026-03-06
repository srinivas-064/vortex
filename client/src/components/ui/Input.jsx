import React from "react";

export const Input = React.forwardRef(function Input(
  { className = "", ...props },
  ref
) {
  return (
    <input
      ref={ref}
      className={`w-full px-4 py-3 rounded-xl glass-input ${className}`}
      {...props}
    />
  );
});

export const Textarea = React.forwardRef(function Textarea(
  { className = "", rows = 4, ...props },
  ref
) {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={`w-full px-4 py-3 rounded-xl glass-input ${className}`}
      {...props}
    />
  );
});
