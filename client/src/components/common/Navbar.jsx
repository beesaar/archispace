import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const linkClass = ({ isActive }) =>
    `text-sm transition-colors ${
      isActive ? "text-ink" : "text-ink-muted hover:text-ink"
    }`;

  return (
    <header className="sticky top-0 z-20 border-b border-border-subtle bg-obsidian/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5 text-ink">
            <span
              className="flex h-7 w-7 items-center justify-center border border-accent/60 bg-surface font-mono text-xs font-semibold text-accent"
              aria-hidden="true"
            >
              AS
            </span>
            <span className="text-sm font-semibold tracking-wide">
              ArchiSpace
            </span>
          </Link>

          <div className="flex items-center gap-6">
            <NavLink to="/" end className={linkClass}>
              Home
            </NavLink>
            {user && (
              <>
                <NavLink to="/dashboard" className={linkClass}>
                  Dashboard
                </NavLink>
                <NavLink to="/profile" className={linkClass}>
                  Profile
                </NavLink>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <span className="hidden font-mono text-xs text-ink-muted sm:inline">
                {user.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="cursor-pointer border border-border-subtle bg-surface px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-ink-muted/60 hover:bg-surface-elevated"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm text-ink-muted transition-colors hover:text-ink"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="border border-accent bg-accent px-3.5 py-1.5 text-xs font-semibold text-obsidian transition-colors hover:border-accent-hover hover:bg-accent-hover"
              >
                Register
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
