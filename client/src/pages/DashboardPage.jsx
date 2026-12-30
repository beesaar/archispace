import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const STATUS_BADGE_STYLES = {
  pending: "border-accent/40 bg-accent/10 text-accent-hover",
  processing: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  completed: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  failed: "border-rose-500/40 bg-rose-500/10 text-rose-300",
};

function DashboardPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchProjects = async () => {
      try {
        const { data } = await api.get("/projects/my");
        if (!isMounted) return;
        setProjects(data.projects || []);
      } catch (err) {
        if (!isMounted) return;
        setError(
          err.response?.data?.message || "Unable to load your projects."
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchProjects();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleVisibility = async (project) => {
    const nextVisibility =
      project.visibility === "public" ? "private" : "public";
    setBusyId(project._id);
    setError("");

    try {
      const { data } = await api.put(`/projects/${project._id}`, {
        visibility: nextVisibility,
      });
      setProjects((prev) =>
        prev.map((item) =>
          item._id === project._id
            ? { ...item, visibility: data.project.visibility }
            : item
        )
      );
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to update project visibility."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (project) => {
    const confirmed = window.confirm(
      `Delete "${project.title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setBusyId(project._id);
    setError("");

    try {
      await api.delete(`/projects/${project._id}`);
      setProjects((prev) => prev.filter((item) => item._id !== project._id));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete project.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-6xl px-6 py-12">
      <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent">
            Workspace &middot; {user?.name}
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
            My Projects
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Manage your architectural drafts, categories, and visibility
            settings.
          </p>
        </div>

        <Link
          to="/projects/new"
          className="inline-flex w-fit items-center justify-center border border-accent bg-accent px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:border-accent-hover hover:bg-accent-hover"
        >
          + New Project
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-6 border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-8 border border-border-subtle bg-surface p-8 text-center font-mono text-xs uppercase tracking-widest text-ink-muted">
          Loading projects...
        </div>
      ) : projects.length === 0 ? (
        <div className="mt-8 border border-border-subtle bg-surface p-12 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-ink-muted">
            No Projects Yet
          </p>
          <h2 className="mt-3 text-xl font-medium text-ink">
            Start your architectural workspace
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
            Create your first project to organize metadata and control whether
            it is publicly visible or kept private.
          </p>
          <Link
            to="/projects/new"
            className="mt-6 inline-flex border border-accent bg-accent px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:border-accent-hover hover:bg-accent-hover"
          >
            Create First Project
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {projects.map((project) => {
            const isBusy = busyId === project._id;
            const isPublic = project.visibility === "public";
            const statusClass =
              STATUS_BADGE_STYLES[project.processingStatus] ||
              STATUS_BADGE_STYLES.pending;

            return (
              <article
                key={project._id}
                className="flex flex-col justify-between border border-border-subtle bg-surface p-6 transition-colors hover:border-ink-muted/40"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                      {project.category}
                    </span>

                    <div className="flex items-center gap-2">
                      <span
                        className={`border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider ${
                          isPublic
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                            : "border-border-subtle bg-surface-elevated text-ink-muted"
                        }`}
                      >
                        {isPublic ? "Public" : "Private"}
                      </span>

                      <span
                        className={`border px-2.5 py-0.5 font-mono text-[11px] lowercase ${statusClass}`}
                      >
                        {project.processingStatus}
                      </span>
                    </div>
                  </div>

                  <h2 className="mt-3 text-lg font-semibold text-ink">
                    {project.title}
                  </h2>

                  <p className="mt-2 line-clamp-2 text-sm text-ink-muted">
                    {project.description || "No description provided."}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4">
                  <Link
                    to={`/projects/${project._id}`}
                    className="border border-border-subtle bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink-muted/60 hover:bg-surface-elevated"
                  >
                    View
                  </Link>

                  <Link
                    to={`/projects/${project._id}/edit`}
                    className="border border-border-subtle bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink-muted/60 hover:bg-surface-elevated"
                  >
                    Edit
                  </Link>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleVisibility(project)}
                    className="cursor-pointer border border-border-subtle bg-obsidian px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent/60 hover:text-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPublic ? "Make Private" : "Make Public"}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(project)}
                    className="ml-auto cursor-pointer border border-rose-500/30 bg-rose-500/5 px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:border-rose-500/60 hover:bg-rose-500/15 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

export default DashboardPage;
