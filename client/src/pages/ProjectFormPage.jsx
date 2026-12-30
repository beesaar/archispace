import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { formatFileSize } from "../utils/formatters";

const PROJECT_CATEGORIES = [
  "Houses",
  "Apartments",
  "Interior designs",
  "Commercial buildings",
  "Other architectural designs",
];

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB
const ALLOWED_EXTENSIONS = [".glb", ".gltf"];

function validateModelFile(file) {
  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  if (!hasValidExt) {
    return "Only .glb and .gltf files are allowed.";
  }

  if (file.size > MAX_FILE_SIZE) {
    return `File is too large (${formatFileSize(file.size)}). Maximum allowed size is 25 MB.`;
  }

  return "";
}

function ProjectFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(PROJECT_CATEGORIES[0]);
  const [visibility, setVisibility] = useState("public");
  const [existingModel, setExistingModel] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  useEffect(() => {
    if (!isEditMode) return;

    let isMounted = true;

    const loadProject = async () => {
      try {
        const { data } = await api.get(`/projects/${id}`);
        if (!isMounted) return;

        const project = data.project;
        if (project.owner?._id !== user?.id) {
          setForbidden(true);
          return;
        }

        setTitle(project.title || "");
        setDescription(project.description || "");
        setCategory(project.category || PROJECT_CATEGORIES[0]);
        setVisibility(project.visibility || "public");
        if (project.modelFile?.storageKey) {
          setExistingModel(project.modelFile);
        }
      } catch (err) {
        if (!isMounted) return;
        if (err.response?.status === 403) {
          setForbidden(true);
        } else {
          setError(
            err.response?.data?.message || "Unable to load project details."
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadProject();

    return () => {
      isMounted = false;
    };
  }, [id, isEditMode, user?.id]);

  const handleFileSelection = (file) => {
    if (!file) return;
    const validationMsg = validateModelFile(file);
    if (validationMsg) {
      setFileError(validationMsg);
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setFileError("");
    setSelectedFile(file);
  };

  const handleRemoveSelectedFile = () => {
    setSelectedFile(null);
    setFileError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFileSelection(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Project title is required.");
      return;
    }

    if (fileError) {
      setError(fileError);
      return;
    }

    setSubmitting(true);

    try {
      if (isEditMode) {
        await api.put(`/projects/${id}`, {
          title: title.trim(),
          description: description.trim(),
          category,
          visibility,
        });

        if (selectedFile) {
          const modelFormData = new FormData();
          modelFormData.append("model", selectedFile);
          await api.post(`/projects/${id}/model`, modelFormData);
        }

        navigate(`/projects/${id}`);
      } else {
        const formData = new FormData();
        formData.append("title", title.trim());
        formData.append("description", description.trim());
        formData.append("category", category);
        formData.append("visibility", visibility);

        if (selectedFile) {
          formData.append("model", selectedFile);
        }

        const { data } = await api.post("/projects", formData);
        navigate(`/projects/${data.project._id}`);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to save project. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center px-6">
        <div className="border border-border-subtle bg-surface px-6 py-4 font-mono text-xs uppercase tracking-widest text-ink-muted">
          Loading project...
        </div>
      </main>
    );
  }

  if (forbidden) {
    return (
      <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-6xl items-center justify-center px-6">
        <div className="w-full max-w-md border border-border-subtle bg-surface p-8 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-rose-300">
            403 &middot; Forbidden
          </p>
          <h1 className="mt-3 text-xl font-semibold text-ink">
            Not Authorized to Edit
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Only the owner of this project can modify its settings.
          </p>
          <Link
            to="/dashboard"
            className="mt-6 inline-flex border border-border-subtle bg-surface-elevated px-4 py-2 text-sm text-ink hover:border-ink-muted/60"
          >
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-6xl px-6 py-12">
      <div className="mx-auto max-w-2xl border border-border-subtle bg-surface p-8 sm:p-10">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent">
          {isEditMode ? "Edit Project" : "New Project"}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          {isEditMode ? "Update Project Details" : "Create a Project"}
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          {isEditMode
            ? "Refine metadata, visibility, or replace the uploaded 3D model."
            : "Configure project details and optionally attach a self-contained .glb or .gltf model."}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-6 border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="project-title"
                className="block font-mono text-xs uppercase tracking-wider text-ink-muted"
              >
                Title
              </label>
              <span className="font-mono text-[11px] text-ink-muted">
                {title.length}/120
              </span>
            </div>
            <input
              id="project-title"
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Cantilevered Courtyard House"
              className="mt-2 w-full border border-border-subtle bg-obsidian px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/50 focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="project-category"
              className="block font-mono text-xs uppercase tracking-wider text-ink-muted"
            >
              Category
            </label>
            <select
              id="project-category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-2 w-full border border-border-subtle bg-obsidian px-3.5 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
            >
              {PROJECT_CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="project-description"
                className="block font-mono text-xs uppercase tracking-wider text-ink-muted"
              >
                Description
              </label>
              <span className="font-mono text-[11px] text-ink-muted">
                {description.length}/2000
              </span>
            </div>
            <textarea
              id="project-description"
              rows={5}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the design intent, materials, spatial layout, or site context..."
              className="mt-2 w-full resize-y border border-border-subtle bg-obsidian px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/50 focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="project-model-file"
                className="block font-mono text-xs uppercase tracking-wider text-ink-muted"
              >
                3D Model File (.glb / .gltf)
              </label>
              <span className="font-mono text-[11px] text-ink-muted">
                Max 25 MB &middot; {isEditMode ? "Optional replace" : "Optional"}
              </span>
            </div>

            {existingModel && !selectedFile && (
              <div className="mt-2 flex items-center justify-between border border-border-subtle bg-surface-elevated px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    Current Model
                  </p>
                  <p className="truncate font-mono text-xs text-ink">
                    {existingModel.originalName}
                  </p>
                </div>
                <span className="shrink-0 pl-4 font-mono text-xs text-ink-muted">
                  {formatFileSize(existingModel.fileSize)}
                </span>
              </div>
            )}

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`mt-2 border border-dashed p-6 text-center transition-colors ${
                isDragging
                  ? "border-accent bg-accent/10"
                  : "border-border-subtle bg-obsidian hover:border-ink-muted/60"
              }`}
            >
              <input
                ref={fileInputRef}
                id="project-model-file"
                type="file"
                accept=".glb,.gltf"
                onChange={(e) => handleFileSelection(e.target.files?.[0])}
                className="sr-only"
              />

              {selectedFile ? (
                <div className="flex flex-col items-center justify-between gap-3 sm:flex-row sm:text-left">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-accent">
                      Ready to Upload
                    </p>
                    <p className="mt-1 truncate font-mono text-sm text-ink">
                      {selectedFile.name}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-ink-muted">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="cursor-pointer border border-border-subtle bg-surface px-3 py-1.5 text-xs text-ink hover:border-ink-muted/60"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveSelectedFile}
                      className="cursor-pointer border border-rose-500/30 bg-rose-500/5 px-3 py-1.5 text-xs text-rose-300 hover:border-rose-500/60"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-ink">
                    Drag and drop a{" "}
                    <span className="font-mono text-accent">.glb</span> or{" "}
                    <span className="font-mono text-accent">.gltf</span> file,
                    or{" "}
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="cursor-pointer font-medium text-accent underline underline-offset-4 hover:text-accent-hover"
                    >
                      browse files
                    </button>
                  </p>
                  <p className="mt-2 font-mono text-[11px] text-ink-muted">
                    Self-contained exports only (no external .bin or texture
                    references).
                  </p>
                </div>
              )}
            </div>

            {fileError && (
              <p className="mt-2 font-mono text-xs text-rose-300">
                {fileError}
              </p>
            )}
          </div>

          <div>
            <span className="block font-mono text-xs uppercase tracking-wider text-ink-muted">
              Visibility
            </span>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setVisibility("public")}
                className={`cursor-pointer border p-4 text-left transition-colors ${
                  visibility === "public"
                    ? "border-accent bg-accent/10"
                    : "border-border-subtle bg-obsidian hover:border-ink-muted/50"
                }`}
              >
                <p className="font-mono text-xs uppercase tracking-wider text-ink">
                  Public
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Anyone can view this project without signing in.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setVisibility("private")}
                className={`cursor-pointer border p-4 text-left transition-colors ${
                  visibility === "private"
                    ? "border-accent bg-accent/10"
                    : "border-border-subtle bg-obsidian hover:border-ink-muted/50"
                }`}
              >
                <p className="font-mono text-xs uppercase tracking-wider text-ink">
                  Private
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Only you can view or edit this project.
                </p>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-border-subtle pt-6">
            <Link
              to={isEditMode ? `/projects/${id}` : "/dashboard"}
              className="border border-border-subtle bg-obsidian px-4 py-2.5 text-sm text-ink-muted transition-colors hover:border-ink-muted/60 hover:text-ink"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer border border-accent bg-accent px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:border-accent-hover hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? selectedFile
                  ? "Uploading & Saving..."
                  : "Saving..."
                : isEditMode
                  ? "Save Changes"
                  : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default ProjectFormPage;
