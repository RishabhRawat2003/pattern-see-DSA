"use client";

import { useEffect, useState } from "react";
import { listAnswers, saveAnswer } from "@/lib/api/client";
import { loadStoredSession } from "@/lib/api/sessionStore";
import { templateLangs } from "@/lib/practice/helpers";
import type { TemplateLang } from "@/lib/types";

/** Reserved id: one answer per pattern (not per problem). */
export const PATTERN_ANSWER_ID = "__pattern__";

type Props = {
  patternSlug: string;
  lang: TemplateLang;
  setLang: (l: TemplateLang) => void;
};

export function UserAnswerPanel({ patternSlug, lang, setLang }: Props) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    const sync = () => setLoggedIn(Boolean(loadStoredSession()));
    sync();
    window.addEventListener("patternsee-session", sync);
    return () => window.removeEventListener("patternsee-session", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const session = loadStoredSession();
    if (!session) {
      setCode("");
      setLoaded(true);
      return;
    }
    let cancelled = false;
    setLoaded(false);
    setError(null);
    void listAnswers(patternSlug)
      .then(({ answers }) => {
        if (cancelled) return;
        const match = answers.find(
          (a) => a.problemId === PATTERN_ANSWER_ID && a.lang === lang,
        );
        setCode(match?.code ?? "");
        setLoaded(true);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not load answer.");
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, patternSlug, lang, loggedIn]);

  useEffect(() => {
    setOpen(false);
    setCode("");
    setStatus(null);
    setError(null);
  }, [patternSlug]);

  const onSave = async () => {
    if (!loadStoredSession()) {
      window.dispatchEvent(new Event("patternsee-open-session"));
      return;
    }
    setSaving(true);
    setError(null);
    setStatus(null);
    try {
      await saveAnswer({
        patternSlug,
        problemId: PATTERN_ANSWER_ID,
        lang,
        code,
      });
      setStatus("Saved to your session.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[#161412]">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="kicker">My answer</p>
          <p className="mt-1 text-sm text-muted">
            Your solution for this whole pattern — synced with your session.
          </p>
        </div>
        <button
          type="button"
          className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${
            open ? "bg-saffron text-ink" : "text-muted hover:text-paper"
          }`}
          onClick={() => {
            if (!open && !loadStoredSession()) {
              window.dispatchEvent(new Event("patternsee-open-session"));
            }
            setOpen((v) => !v);
          }}
          aria-expanded={open}
        >
          {open ? "Hide" : "Write / view"}
        </button>
      </div>

      {open ? (
        <div className="space-y-3 border-t border-[var(--line)] px-4 py-4 sm:px-5">
          {!loggedIn ? (
            <p className="text-sm text-muted">
              Login with your session to save and restore this answer on any device.
            </p>
          ) : null}

          <div className="viz-scroll flex gap-1">
            {templateLangs.map((l) => (
              <button
                key={l.id}
                type="button"
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${
                  lang === l.id ? "bg-saffron text-ink" : "text-muted hover:text-paper"
                }`}
                onClick={() => {
                  setLang(l.id);
                  window.localStorage.setItem("patternsee-template-lang", l.id);
                }}
              >
                {l.label}
              </button>
            ))}
          </div>

          {!loaded ? (
            <p className="text-sm text-muted">Loading your answer…</p>
          ) : (
            <textarea
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                setStatus(null);
              }}
              spellCheck={false}
              rows={14}
              className="w-full resize-y rounded-xl border border-[var(--line)] bg-[#0c0b0a] px-3 py-3 font-mono text-[12px] leading-6 text-paper/90 outline-none"
              placeholder="// Write your pattern solution here. Save to open it again from any device."
            />
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-primary px-4 py-2 text-xs disabled:opacity-60"
              disabled={saving || !loaded}
              onClick={() => void onSave()}
            >
              {saving ? "Saving…" : "Save answer"}
            </button>
            {status ? <p className="text-xs text-jade">{status}</p> : null}
            {error ? <p className="text-xs text-[var(--rose)]">{error}</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
