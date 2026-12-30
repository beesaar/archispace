import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function ProjectDetailPage() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (authLoading) return;

    let isMounted = true;

    const fetchProject = async () => {
      setLoading(true);
      setErrorStatus(null);
      setErrorMessage("");

      try {
        const { data } = await api.get(`/projects/${id}`);
        if (!isMounted) return;
        setProject(data.project);
      } catch (err) {
        if (!isMounted) return;
        setErrorStatus(err.response?.status || 500);
        setErrorMessage(
          err.response?.data?.message || "Unable to load this project."
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchProject();

    return () => {
      isMounted = false;
    };
  }, [id, authLoading, user?.id]);

  if (loading || authLoading) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center px-6">
        <div className="border border-border-subtle bg-surface px-6 py-4 font-mono text-xs uppercase tracking-widest text-ink-muted">
          Loading project...
        </div>
      </main>
    );
  }

  if (errorStatus === 403) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center px-6">
        <div className="w-full max-w-lg border border-border-subtle bg-surface p-10 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-rose-300">
            403 &middot; Restricted
          </p>
          <h1 className="mt-3 text-2xl font-semibold text-ink">
            Private Project &ndash; Access Denied
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            This project is marked private and can only be viewed by its owner.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="border border-accent bg-accent px-4 py-2 text-sm font-semibold text-obsidian hover:bg-accent-hover"
              >
                Go to Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="border border-accent bg-accent px-4 py-2 text-sm font-semibold text-obsidian hover:bg-accent-hover"
              >
                Sign In
              </Link>
            )}
            <Link
              to="/"
              className="border border-border-subtle bg-surface-elevated px-4 py-2 text-sm text-ink hover:border-ink-muted/60"
            >
              Back Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (errorStatus || !project) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center px-6">
        <div className="w-full max-w-lg border border-border-subtle bg-surface p-10 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-ink-muted">
            {errorStatus || 404} &middot; Error
          </p>
          <h1 className="mt-3 text-2xl font-semibold text-ink">
            Project Not Found
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            {errorMessage || "The requested project does not exist."}
          </p>
          <Link
            to={user ? "/dashboard" : "/"}
            className="mt-6 inline-flex border border-border-subtle bg-surface-elevated px-4 py-2 text-sm text-ink hover:border-ink-muted/60"
          >
            {user ? "Back to Dashboard" : "Back Home"}
          </Link>
        </div>
      </main>
    );
  }

  const isOwner = Boolean(user && project.owner && user.id === project.owner._id);
  const isPublic = project.visibility === "public";

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-6xl px-6 py-12">
      <div className="border border-border-subtle bg-surface p-8 sm:p-10">
        <div className="flex flex-col justify-between gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs uppercase tracking-wider text-accent">
                {project.category}
              </span>
              <span
                className={`border px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider ${
                  isPublic
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-border-subtle bg-surface-elevated text-ink-muted"
                }`}
              >
                {isPublic ? "Public" : "Private"}
              </span>
              <span className="border border-border-subtle bg-obsidian px-2.5 py-0.5 font-mono text-[11px] lowercase text-ink-muted">
                status: {project.processingStatus}
              </span>
            </div>

            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">
              {project.title}
            </h1>

            <p className="mt-2 text-sm text-ink-muted">
              By <span className="text-ink">{project.owner?.name || "Unknown"}</span>
              {project.createdAt && (
                <>
                  {" "}
                  &middot;{" "}
                  <span className="font-mono text-xs">
                    {new Date(project.createdAt).toLocaleDateString()}
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {isOwner && (
              <Link
                to={`/projects/${project._id}/edit`}
                className="border border-accent bg-accent px-4 py-2 text-xs font-semibold text-obsidian transition-colors hover:border-accent-hover hover:bg-accent-hover"
              >
                Edit Project
              </Link>
            )}
            <Link
              to={user ? "/dashboard" : "/"}
              className="border border-border-subtle bg-obsidian px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-ink-muted/60 hover:bg-surface-elevated"
            >
              Back
            </Link>
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="flex min-h-[320px] flex-col items-center justify-center border border-dashed border-border-subtle bg-obsidian p-8 text-center">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent">
                Viewport &middot; Phase 3
              </p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
                3D Model Viewer &amp; Mesh Analysis will appear here once model
                upload is enabled in Phase 3.
              </p>
            </div>
          </div>

          <aside className="space-y-6">
            <div className="border border-border-subtle bg-obsidian p-5">
              <h2 className="font-mono text-xs uppercase tracking-widest text-ink-muted">
                Description
              </h2>
              <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink">
                {project.description || "No description provided."}
              </p>
            </div>

            <div className="border border-border-subtle bg-obsidian p-5">
              <h2 className="font-mono text-xs uppercase tracking-widest text-ink-muted">
                Author
              </h2>
              <p className="mt-2 text-sm font-medium text-ink">
                {project.owner?.name || "Unknown"}
              </p>
              {project.owner?.bio && (
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  {project.owner.bio}
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default ProjectDetailPage;
