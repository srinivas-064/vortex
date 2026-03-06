import React from "react";
import { useToast } from "../../context/ToastContext.jsx";
import { X } from "lucide-react";

export function ToastHost() {
  const { toasts, removeToast } = useToast();
  return (
    <div className="fixed bottom-6 sm:bottom-auto sm:top-6 right-0 sm:right-6 left-0 sm:left-auto px-4 sm:px-0 z-[100] flex flex-col gap-3 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="glass-panel border border-white/10 shadow-[0_10px_30px_rgba(0,0,0,0.5)] rounded-2xl p-4 min-w-[280px] max-w-sm sm:max-w-md w-full animate-fade-in-up pointer-events-auto"
        >
          <div className="flex justify-between items-start gap-3">
            <div className="flex-1">
              <p className="text-sm font-bold text-white tracking-wide">{t.title || "Notification"}</p>
              {t.description && (
                <p className="text-xs text-indigo-200/80 mt-1.5 font-medium leading-relaxed">{t.description}</p>
              )}
            </div>
            <button className="text-indigo-300 hover:text-white hover:bg-white/10 p-1.5 rounded-full transition-colors flex-shrink-0" onClick={() => removeToast(t.id)}>
              <X size={16} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
