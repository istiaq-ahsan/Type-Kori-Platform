import { useState } from "react";
import * as authApi from "../auth-client";
import {
  clearGuestResults,
  readGuestResults,
} from "../../practice/lib/guest-results";
import { importGuestResults } from "../../practice/api/sessions-api";

export function AuthPage() {
  const [mode, setMode] = useState("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setPending(true);

    try {
      await (
        mode === "sign-up"
          ? authApi.register({
              name,
              email,
              password,
            })
          : authApi.login({
              email,
              password,
            })
      );
      const guestResults = readGuestResults();
      if (guestResults.length > 0) {
        await importGuestResults(guestResults);
        clearGuestResults();
      }
      window.location.assign("/");
    } catch {
      setError("Authentication failed");
    } finally {
      setPending(false);
    }
  }

  async function handleGoogleSignIn() {
    setError("");
    try {
      const credential = window.prompt("Paste your Google ID token");
      if (credential) {
        await authApi.google({ idToken: credential });
        const guestResults = readGuestResults();
        if (guestResults.length > 0) {
          await importGuestResults(guestResults);
          clearGuestResults();
        }
        window.location.assign("/");
      }
    } catch (authError) {
      setError(authError.message || "Google sign-in failed");
    }
  }

  return (
    <section className="mx-auto max-w-md rounded-lg bg-surface p-8">
      <div className="mb-6 flex gap-2">
        {["sign-in", "sign-up"].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            className={`flex-1 rounded-md px-4 py-2 ${
              mode === value ? "bg-accent text-bg" : "text-untyped"
            }`}
          >
            {value === "sign-in" ? "Sign in" : "Sign up"}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "sign-up" && (
          <label className="block">
            <span className="mb-1 block text-sm text-untyped">Name</span>
            <input
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-md border border-untyped/30 bg-bg px-3 py-2"
            />
          </label>
        )}

        <label className="block">
          <span className="mb-1 block text-sm text-untyped">Email</span>
          <input
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-md border border-untyped/30 bg-bg px-3 py-2"
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-sm text-untyped">Password</span>
          <input
            required
            type="password"
            minLength={8}
            autoComplete={
              mode === "sign-up" ? "new-password" : "current-password"
            }
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-md border border-untyped/30 bg-bg px-3 py-2"
          />
        </label>

        {error && <p className="text-sm text-error">{error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-md bg-accent px-4 py-2 font-medium text-bg disabled:opacity-60"
        >
          {pending
            ? "Please wait..."
            : mode === "sign-up"
              ? "Create account"
              : "Sign in"}
        </button>
      </form>

      <button
        type="button"
        onClick={handleGoogleSignIn}
        className="mt-4 w-full rounded-md border border-untyped/30 px-4 py-2"
      >
        Continue with Google
      </button>
    </section>
  );
}
