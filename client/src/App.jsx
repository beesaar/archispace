import { useEffect, useState } from "react";
import api from "./api/axios";

function App() {
  const [status, setStatus] = useState("checking");
  const [message, setMessage] = useState("Checking API connection...");

  useEffect(() => {
    let isMounted = true;

    const checkHealth = async () => {
      try {
        const { data } = await api.get("/health");
        if (!isMounted) return;
        setStatus(data.status === "ok" ? "ok" : "error");
        setMessage(data.message || "API responded");
      } catch (error) {
        if (!isMounted) return;
        setStatus("error");
        setMessage(
          error.response?.data?.message ||
            "Unable to reach the API server. Make sure the backend is running."
        );
      }
    };

    checkHealth();

    return () => {
      isMounted = false;
    };
  }, []);

  const badgeStyles =
    status === "ok"
      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
      : status === "error"
        ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
        : "border-amber-500/30 bg-amber-500/10 text-amber-300";

  const dotStyles =
    status === "ok"
      ? "bg-emerald-400"
      : status === "error"
        ? "bg-rose-400"
        : "bg-amber-400 animate-pulse";

  const label =
    status === "ok"
      ? "API Online"
      : status === "error"
        ? "API Offline"
        : "Connecting";

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900/70 p-8 shadow-2xl backdrop-blur">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
          Phase 1A &middot; Foundation
        </p>

        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
          ArchiSpace &ndash; 3D Architectural Design Community
        </h1>

        <p className="mt-3 text-sm text-slate-400">
          Browser-based platform for 3D architectural model showcase, automated
          analysis, spatial review, and weighted peer evaluation.
        </p>

        <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Backend Health Status
            </p>
            <p className="mt-1 text-sm text-slate-200">{message}</p>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${badgeStyles}`}
          >
            <span className={`h-2 w-2 rounded-full ${dotStyles}`} />
            {label}
          </span>
        </div>
      </div>
    </main>
  );
}

export default App;
