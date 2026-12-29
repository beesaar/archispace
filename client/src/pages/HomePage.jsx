import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function HomePage() {
  const { user } = useAuth();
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
        : "border-accent/40 bg-accent/10 text-accent-hover";

  const dotStyles =
    status === "ok"
      ? "bg-emerald-400"
      : status === "error"
        ? "bg-rose-400"
        : "bg-accent animate-pulse";

  const label =
    status === "ok"
      ? "API ONLINE"
      : status === "error"
        ? "API OFFLINE"
        : "CONNECTING";

  return (
    <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center px-6 py-16">
      <section className="w-full max-w-3xl border border-border-subtle bg-surface p-8 sm:p-12">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent">
          Phase 1B &middot; Studio Foundation
        </p>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          ArchiSpace &ndash; 3D Architectural Design Community
        </h1>

        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
          A browser-based platform for architectural `.glb`/`.gltf` model
          showcases, automated geometry validation, spatial commenting, and
          weighted peer evaluation.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          {user ? (
            <Link
              to="/dashboard"
              className="border border-accent bg-accent px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:border-accent-hover hover:bg-accent-hover"
            >
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/register"
                className="border border-accent bg-accent px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:border-accent-hover hover:bg-accent-hover"
              >
                Create Account
              </Link>
              <Link
                to="/login"
                className="border border-border-subtle bg-surface-elevated px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink-muted/60"
              >
                Sign In
              </Link>
            </>
          )}
        </div>

        <div className="mt-10 flex flex-col justify-between gap-4 border-t border-border-subtle pt-6 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
              GET /api/health
            </p>
            <p className="mt-1 text-sm text-ink">{message}</p>
          </div>

          <span
            className={`inline-flex w-fit shrink-0 items-center gap-2 border px-3 py-1 font-mono text-xs ${badgeStyles}`}
          >
            <span className={`h-2 w-2 rounded-full ${dotStyles}`} />
            {label}
          </span>
        </div>
      </section>
    </main>
  );
}

export default HomePage;
