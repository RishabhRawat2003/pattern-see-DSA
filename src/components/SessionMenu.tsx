"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { createOrLoginSession, logoutSession } from "@/lib/api/client";
import {
  loadStoredSession,
  type StoredSession,
} from "@/lib/api/sessionStore";

type Mode = "create" | "login";

export function SessionMenu() {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("create");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const sync = () => setSession(loadStoredSession());
    const openMenu = () => {
      setError(null);
      setOpen(true);
    };
    sync();
    window.addEventListener("patternsee-session", sync);
    window.addEventListener("patternsee-open-session", openMenu);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("patternsee-session", sync);
      window.removeEventListener("patternsee-open-session", openMenu);
      window.removeEventListener("storage", sync);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await createOrLoginSession({
        mode,
        email,
        name: mode === "create" ? name : name || undefined,
      });
      setSession(result.stored);
      setOpen(false);
      setName("");
      setEmail("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start session.");
    } finally {
      setBusy(false);
    }
  };

  const modal =
    open && mounted
      ? createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto overscroll-contain bg-black/75 p-4"
            onClick={() => setOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="session-title"
              className="my-auto w-full max-w-md rounded-2xl border border-[var(--line)] bg-[#161412] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="kicker">Learner session</p>
                  <h2 id="session-title" className="mt-2 text-lg text-paper">
                    {mode === "create" ? "Create session" : "Login to session"}
                  </h2>
                  <p className="mt-2 text-sm text-muted">
                    {mode === "create"
                      ? "New here? Add your name and email to save answers."
                      : "Use the same email on any device to restore your answers."}
                  </p>
                </div>
                <button
                  type="button"
                  className="text-sm text-muted hover:text-paper"
                  onClick={() => setOpen(false)}
                >
                  Close
                </button>
              </div>

              <div className="mt-4 flex gap-1 rounded-full border border-[var(--line)] bg-[#0c0b0a] p-1">
                {(
                  [
                    ["create", "Create"],
                    ["login", "Login"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`flex-1 rounded-full px-3 py-1.5 text-xs ${
                      mode === id ? "bg-saffron text-ink" : "text-muted hover:text-paper"
                    }`}
                    onClick={() => {
                      setMode(id);
                      setError(null);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <form className="mt-5 space-y-3" onSubmit={submit}>
                {mode === "create" ? (
                  <label className="block">
                    <span className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-muted">
                      Name
                    </span>
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      maxLength={80}
                      className="w-full rounded-xl border border-[var(--line)] bg-[#0c0b0a] px-3 py-2 text-sm text-paper outline-none focus:border-saffron/50"
                      placeholder="Your name"
                      autoComplete="name"
                    />
                  </label>
                ) : null}
                <label className="block">
                  <span className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-muted">
                    Email
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    maxLength={160}
                    className="w-full rounded-xl border border-[var(--line)] bg-[#0c0b0a] px-3 py-2 text-sm text-paper outline-none focus:border-saffron/50"
                    placeholder="you@email.com"
                    autoComplete="email"
                  />
                </label>
                {error ? <p className="text-sm text-[var(--rose)]">{error}</p> : null}
                <button
                  type="submit"
                  disabled={busy}
                  className="btn btn-primary w-full py-2.5 text-sm disabled:opacity-60"
                >
                  {busy ? "Working…" : mode === "create" ? "Create session" : "Login"}
                </button>
              </form>
            </div>
          </div>,
          document.body,
        )
      : null;

  return (
    <>
      {session ? (
        <div className="hidden items-center gap-2 sm:flex">
          <span className="max-w-[7rem] truncate text-xs text-muted" title={session.email}>
            {session.name}
          </span>
          <button
            type="button"
            className="text-xs text-muted hover:text-paper"
            onClick={() => void logoutSession().then(() => setSession(null))}
          >
            Logout
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="hidden min-h-10 items-center px-1 text-xs text-muted hover:text-paper sm:inline-flex"
          onClick={() => {
            setError(null);
            setOpen(true);
          }}
        >
          Session
        </button>
      )}

      <button
        type="button"
        aria-label={session ? `Sign out ${session.name}` : "Sign in or start a session"}
        title={session ? `Sign out ${session.name}` : "Session"}
        className={`grid h-10 w-10 place-items-center rounded-full border sm:hidden ${
          session ? "border-jade/40 text-jade" : "border-[var(--line)] text-muted hover:text-paper"
        }`}
        onClick={() =>
          session
            ? void logoutSession().then(() => setSession(null))
            : (setError(null), setOpen(true))
        }
      >
        <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="8" r="3.5" />
          <path d="M5 20c1.2-3.6 4-5.5 7-5.5s5.8 1.9 7 5.5" />
        </svg>
      </button>

      {modal}
    </>
  );
}
