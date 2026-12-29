import { useAuth } from "../context/AuthContext";

function DashboardPage() {
  const { user } = useAuth();

  return (
    <main className="mx-auto min-h-[calc(100vh-4rem)] max-w-6xl px-6 py-12">
      <div className="border border-border-subtle bg-surface p-8 sm:p-10">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-accent">
          Protected Workspace
        </p>

        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">
          Welcome, {user?.name}
        </h1>

        <p className="mt-2 text-sm text-ink-muted">
          You are signed in and authenticated with a verified JWT session.
        </p>

        <dl className="mt-8 grid gap-4 border-t border-border-subtle pt-6 sm:grid-cols-2">
          <div className="border border-border-subtle bg-obsidian p-4">
            <dt className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
              Account Name
            </dt>
            <dd className="mt-1.5 text-sm text-ink">{user?.name}</dd>
          </div>

          <div className="border border-border-subtle bg-obsidian p-4">
            <dt className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">
              Email Address
            </dt>
            <dd className="mt-1.5 font-mono text-sm text-ink">{user?.email}</dd>
          </div>
        </dl>

        <div className="mt-6 border border-border-subtle bg-surface-elevated px-4 py-3 font-mono text-xs text-ink-muted">
          Session status: <span className="text-emerald-300">authenticated</span>{" "}
          &middot; Model uploads and profile editing begin in Phase 2.
        </div>
      </div>
    </main>
  );
}

export default DashboardPage;
