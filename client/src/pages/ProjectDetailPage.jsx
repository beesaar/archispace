import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { formatFileSize } from "../utils/formatters";

const READINESS_STYLES = {
  optimal: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  warning: "border-accent/40 bg-accent/10 text-accent-hover",
  heavy: "border-rose-500/40 bg-rose-500/10 text-rose-300",
  unknown: "border-border-subtle bg-surface-elevated text-ink-muted",
};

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

  const hasModelFile = Boolean(project?.modelFile?.storageKey);
  const status = project?.processingStatus;
  const shouldPoll =
    hasModelFile && (status === "pending" || status === "processing");

  useEffect(() => {
    if (!shouldPoll) return undefined;

    let isMounted = true;

    const intervalId = setInterval(async () => {
      try {
        const { data } = await api.get(`/projects/${id}/status`);
        if (!isMounted) return;

        setProject((prev) =>
          prev
            ? {
                ...prev,
                processingStatus: data.processingStatus,
                processingError: data.processingError,
                modelFile: data.modelFile,
                metadata: data.metadata,
                browserReadiness: data.browserReadiness,
              }
            : prev
        );

        if (
          data.processingStatus === "completed" ||
          data.processingStatus === "failed"
        ) {
          clearInterval(intervalId);
        }
      } catch {
        // Keep silent during transient polling errors
      }
    }, 2000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, [id, shouldPoll]);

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
  const metadata = project.metadata || {};
  const bbox = metadata.boundingBox || { width: 0, height: 0, depth: 0 };
  const readiness = project.browserReadiness || {
    status: "unknown",
    warnings: [],
  };
  const readinessStyle =
    READINESS_STYLES[readiness.status] || READINESS_STYLES.unknown;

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
                status: {hasModelFile ? project.processingStatus : "no-model"}
              </span>
            </div>

            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">
              {project.title}
            </h1>

            <p className="mt-2 text-sm text-ink-muted">
              By{" "}
              <span className="text-ink">{project.owner?.name || "Unknown"}</span>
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
          <div className="space-y-6 lg:col-span-2">
            <div className="flex min-h-[300px] flex-col items-center justify-center border border-dashed border-border-subtle bg-obsidian p-8 text-center">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent">
                Viewport &middot; Phase 4
              </p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
                {hasModelFile
                  ? "Model uploaded and stored. Interactive Three.js 3D rendering will appear here in Phase 4."
                  : "No 3D model uploaded yet. Interactive Three.js 3D rendering will appear here in Phase 4."}
              </p>
              {hasModelFile && (
                <p className="mt-4 border border-border-subtle bg-surface px-3 py-1.5 font-mono text-xs text-ink">
                  {project.modelFile.originalName} &middot;{" "}
                  {formatFileSize(project.modelFile.fileSize)}
                </p>
              )}
            </div>

            {hasModelFile && shouldPoll && (
              <div className="flex items-center gap-3 border border-accent/40 bg-accent/10 px-5 py-4">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-accent" />
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-accent-hover">
                    Pipeline Status: {project.processingStatus}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-muted">
                    Validating model structure and extracting metadata...
                  </p>
                </div>
              </div>
            )}

            {hasModelFile && project.processingStatus === "failed" && (
              <div
                role="alert"
                className="border border-rose-500/40 bg-rose-500/10 p-5"
              >
                <p className="font-mono text-xs uppercase tracking-widest text-rose-300">
                  Processing Failed
                </p>
                <p className="mt-2 text-sm text-rose-200">
                  {project.processingError ||
                    "An unexpected error occurred while processing this model."}
                </p>
                {isOwner && (
                  <Link
                    to={`/projects/${project._id}/edit`}
                    className="mt-4 inline-flex border border-rose-500/50 bg-obsidian px-3.5 py-1.5 font-mono text-xs text-rose-200 hover:border-rose-400"
                  >
                    Upload Replacement Model
                  </Link>
                )}
              </div>
            )}

            {hasModelFile && project.processingStatus === "completed" && (
              <section className="border border-border-subtle bg-obsidian p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
                      Telemetry
                    </p>
                    <h2 className="mt-1 text-base font-semibold text-ink">
                      Technical Metadata &amp; Browser-Readiness
                    </h2>
                  </div>

                  <span
                    className={`border px-3 py-1 font-mono text-xs uppercase tracking-wider ${readinessStyle}`}
                  >
                    readiness: {readiness.status}
                  </span>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="border border-border-subtle bg-surface p-3.5">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      Format
                    </dt>
                    <dd className="mt-1 font-mono text-sm uppercase text-ink">
                      .{project.modelFile.format}
                    </dd>
                  </div>

                  <div className="border border-border-subtle bg-surface p-3.5">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      File Size
                    </dt>
                    <dd className="mt-1 font-mono text-sm text-ink">
                      {formatFileSize(project.modelFile.fileSize)}
                    </dd>
                  </div>

                  <div className="border border-border-subtle bg-surface p-3.5">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      Polygons
                    </dt>
                    <dd className="mt-1 font-mono text-sm text-ink">
                      {(metadata.polygonCount || 0).toLocaleString()}
                    </dd>
                  </div>

                  <div className="border border-border-subtle bg-surface p-3.5">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      Vertices
                    </dt>
                    <dd className="mt-1 font-mono text-sm text-ink">
                      {(metadata.vertexCount || 0).toLocaleString()}
                    </dd>
                  </div>

                  <div className="border border-border-subtle bg-surface p-3.5">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      Meshes
                    </dt>
                    <dd className="mt-1 font-mono text-sm text-ink">
                      {(metadata.meshCount || 0).toLocaleString()}
                    </dd>
                  </div>

                  <div className="border border-border-subtle bg-surface p-3.5">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      Nodes
                    </dt>
                    <dd className="mt-1 font-mono text-sm text-ink">
                      {(metadata.nodeCount || 0).toLocaleString()}
                    </dd>
                  </div>

                  <div className="border border-border-subtle bg-surface p-3.5">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      Materials
                    </dt>
                    <dd className="mt-1 font-mono text-sm text-ink">
                      {(metadata.materialCount || 0).toLocaleString()}
                    </dd>
                  </div>

                  <div className="border border-border-subtle bg-surface p-3.5">
                    <dt className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      Bounding Box
                    </dt>
                    <dd className="mt-1 font-mono text-xs text-ink">
                      {bbox.width} &times; {bbox.height} &times; {bbox.depth}
                    </dd>
                  </div>
                </dl>

                {readiness.warnings?.length > 0 ? (
                  <div className="mt-4 border border-accent/30 bg-accent/5 p-4">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-accent-hover">
                      Performance Warnings
                    </p>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-ink-muted">
                      {readiness.warnings.map((warning, idx) => (
                        <li key={idx}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="mt-4 font-mono text-xs text-emerald-300">
                    No file-size or polygon-budget warnings detected.
                  </p>
                )}
              </section>
            )}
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
