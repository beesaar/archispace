import { useEffect, useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

function ProfilePage() {
  const { user, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setBio(user.bio || "");
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Name cannot be empty.");
      return;
    }

    if (bio.trim().length > 300) {
      setError("Bio cannot exceed 300 characters.");
      return;
    }

    setSaving(true);

    try {
      const { data } = await api.put("/users/profile", {
        name: name.trim(),
        bio: bio.trim(),
      });
      updateUser(data.user);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to update profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-6xl px-6 py-12">
      <div className="mx-auto max-w-2xl border border-border-subtle bg-surface p-8 sm:p-10">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent">
          Account
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
          Profile Settings
        </h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          Update the display name and bio shown on your architectural projects.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-6 border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mt-6 border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300"
          >
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div>
            <label
              htmlFor="profile-email"
              className="block font-mono text-xs uppercase tracking-wider text-ink-muted"
            >
              Email Address (Read-only)
            </label>
            <input
              id="profile-email"
              type="email"
              readOnly
              disabled
              value={user?.email || ""}
              className="mt-2 w-full cursor-not-allowed border border-border-subtle bg-surface-elevated px-3.5 py-2.5 font-mono text-sm text-ink-muted"
            />
          </div>

          <div>
            <label
              htmlFor="profile-name"
              className="block font-mono text-xs uppercase tracking-wider text-ink-muted"
            >
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="mt-2 w-full border border-border-subtle bg-obsidian px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/50 focus:border-accent focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="profile-bio"
                className="block font-mono text-xs uppercase tracking-wider text-ink-muted"
              >
                Bio
              </label>
              <span className="font-mono text-[11px] text-ink-muted">
                {bio.length}/300
              </span>
            </div>
            <textarea
              id="profile-bio"
              rows={4}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Architect, student, or designer specializing in..."
              className="mt-2 w-full resize-none border border-border-subtle bg-obsidian px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/50 focus:border-accent focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end border-t border-border-subtle pt-6">
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer border border-accent bg-accent px-5 py-2.5 text-sm font-semibold text-obsidian transition-colors hover:border-accent-hover hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default ProfilePage;
