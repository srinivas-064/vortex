import React from "react";
import { useNavigate, useRouteError, isRouteErrorResponse } from "react-router-dom";
import { AlertTriangle } from "lucide-react";

function ErrorPage({ variant = "auto" }) {
  const navigate = useNavigate();
  const routeError = useRouteError();

  const forced404 = variant === "404";

  let code = "500";
  let title = "Something went wrong";
  let subtitle = "An unexpected error occurred. Please try again.";

  if (forced404) {
    code = "404";
    title = "Page not found";
    subtitle = "The page you’re looking for doesn’t exist or was moved.";
  } else if (routeError) {
    if (isRouteErrorResponse(routeError)) {
      code = String(routeError.status);
      title = routeError.status === 404 ? "Page not found" : "Something went wrong";
      subtitle =
        routeError.statusText ||
        routeError.data?.message ||
        subtitle;
    } else if (routeError?.message) {
      subtitle = routeError.message;
    }
  }

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-16 animate-fade-in-up">
      <div className="w-full max-w-lg">
        <div className="glass-panel rounded-[2.5rem] shadow-[0_20px_40px_rgba(0,0,0,0.3)] p-10 border border-white/10 relative overflow-hidden">
          {/* Decorative background blur */}
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-rose-500/20 rounded-full blur-3xl pointer-events-none" />
          {/* Icon */}
          <div className="flex justify-center mb-8 relative z-10">
            <div className="w-20 h-20 rounded-3xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center shadow-[0_0_15px_rgba(244,63,94,0.3)] backdrop-blur-md">
              <AlertTriangle size={36} className="text-rose-400" />
            </div>
          </div>

          {/* Text */}
          <div className="text-center relative z-10">
            <p className="inline-block px-3 py-1 mb-4 rounded-full text-xs font-bold text-rose-300 bg-rose-900/40 border border-rose-500/30 tracking-widest uppercase shadow-inner">
              ERROR {code}
            </p>
            <h1 className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-rose-200 leading-tight">
              {title}
            </h1>
            <p className="mt-4 text-indigo-200/80 font-medium">
              {subtitle}
            </p>
          </div>

          {/* Error details (only for real errors, not 404) */}
          {!forced404 && routeError && !isRouteErrorResponse(routeError) && (
            <div className="mt-8 glass border border-red-500/20 rounded-2xl p-5 text-sm font-mono text-red-300/80 overflow-auto relative z-10 shadow-inner custom-scrollbar custom-scrollbar-red">
              <pre className="whitespace-pre-wrap">
                {String(routeError?.stack || routeError)}
              </pre>
            </div>
          )}

          {/* Back Button */}
          <div className="mt-10 flex justify-center relative z-10">
            <button
              onClick={handleBack}
              className="inline-flex items-center gap-3 px-8 py-3.5 rounded-2xl
                         bg-indigo-600/80 border border-indigo-400/30 backdrop-blur-md
                         text-white font-bold tracking-wide
                         hover:bg-indigo-500/80 hover:border-indigo-400/50
                         transition-all duration-300 shadow-[0_8px_20px_rgba(79,70,229,0.3)]
                         hover:shadow-[0_12px_25px_rgba(79,70,229,0.5)] transform hover:-translate-y-1"
            >
              <span className="text-xl leading-none">&larr;</span> Go Back
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ErrorPage;
