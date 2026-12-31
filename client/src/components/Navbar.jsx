import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { useTheme } from "../app/theme-context";
import * as authApi from "../features/auth/auth-client";

const themes = [
  ["midnight-neon", "Midnight"],
  ["paper", "Paper"],
  ["terminal", "Terminal"],
  ["sakura", "Sakura"],
];

const links = [
  ["/", "Practice"],
  ["/games", "Games"],
  ["/stats", "Stats"],
  ["/leaderboard", "Leaderboard"],
  ["/settings", "Settings"],
];

export function Navbar() {
  const { theme, setTheme } = useTheme();
  const [session, setSession] = useState(null);

  useEffect(() => {
    authApi
      .me()
      .then(setSession)
      .catch(() => setSession(null));
  }, []);

  async function handleSignOut() {
    await authApi.logout();
    setSession(null);
  }

  return (
    <header className="border-b border-untyped/20 bg-surface">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <NavLink
          to="/"
          className="font-display text-xl font-bold text-highlight"
        >
          Typing Platform
        </NavLink>

        <div className="flex flex-wrap items-center gap-4">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                isActive ? "text-highlight" : "text-untyped"
              }
            >
              {label}
            </NavLink>
          ))}

          <select
            aria-label="Theme"
            value={theme}
            onChange={(event) => setTheme(event.target.value)}
            className="rounded-md border border-untyped/30 bg-bg px-2 py-1 text-sm text-typed"
          >
            {themes.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          {session ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="text-untyped"
            >
              Sign out
            </button>
          ) : (
            <NavLink to="/auth" className="text-highlight">
              Sign in
            </NavLink>
          )}
        </div>
      </nav>
    </header>
  );
}
