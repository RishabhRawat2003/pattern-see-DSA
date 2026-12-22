"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CodeRunner } from "@/components/CodeRunner";
import { UserAnswerPanel } from "@/components/UserAnswerPanel";
import { PatternPlayer } from "@/components/viz/PatternPlayer";
import { loadProblemSolution } from "@/lib/practice/loadSolution";
import type { PracticeSummary, ProblemSolution, TemplateLang } from "@/lib/types";
import {
  getEntry,
  isDue,
  loadProgress,
  setMark,
  toggleSolved,
  type PatternProgress,
} from "@/lib/progress";

const LANG_KEY = "patternsee-template-lang";

export function PatternDrill({ slug, pack }: { slug: string; pack: PracticeSummary }) {
  const [entry, setEntry] = useState<PatternProgress>({ mark: "unset", solved: [] });
  const [lang, setLang] = useState<TemplateLang>("python");
  const [openId, setOpenId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [solutions, setSolutions] = useState<Record<string, ProblemSolution | null>>({});
  const slugRef = useRef(slug);
  slugRef.current = slug;

  const refresh = useCallback(() => {
    setEntry(getEntry(loadProgress(), slug));
  }, [slug]);

  useEffect(() => {
    refresh();
    const saved = window.localStorage.getItem(LANG_KEY);
    if (saved === "python" || saved === "cpp" || saved === "java" || saved === "javascript") {
      setLang(saved);
    }
    window.addEventListener("patternsee-progress", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("patternsee-progress", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  useEffect(() => {
    setOpenId(null);
    setLoadingId(null);
    setSolutions({});
  }, [slug]);

  const fetchSolution = (id: string) => {
    const requestedSlug = slug;
    setLoadingId(id);
    void loadProblemSolution(requestedSlug, id)
      .then((solution) => {
        if (slugRef.current !== requestedSlug) return;
        setSolutions((prev) => ({ ...prev, [id]: solution }));
      })
      .catch(() => {
        if (slugRef.current !== requestedSlug) return;
        setSolutions((prev) => ({ ...prev, [id]: null }));
      })
      .finally(() => {
        if (slugRef.current !== requestedSlug) return;
        setLoadingId((current) => (current === id ? null : current));
      });
  };

  const openSolution = (id: string) => {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    if (solutions[id] !== undefined) return;
    fetchSolution(id);
  };

  const due = isDue(entry);
  const solvedSet = new Set(entry.solved);
  const code = pack.templates[lang];

  return (
    <section className="mt-8 space-y-4">
      <div className="surface rounded-2xl p-5">
        <h2 className="kicker">From the prompt</h2>
        <p className="mt-3 text-sm leading-7 text-paper/85">{pack.cue}</p>
      </div>

      <div>
        <h2 className="kicker mb-3">Pattern template</h2>
        <CodeRunner
          lang={lang}
          setLang={(l) => {
            setLang(l);
            window.localStorage.setItem(LANG_KEY, l);
          }}
          initialCode={code}
          resetKey={`${slug}-${lang}`}
          hint="Skeleton for the pattern — copy and adapt from memory."
        />
      </div>

      <UserAnswerPanel patternSlug={slug} lang={lang} setLang={setLang} />

      <div className="surface rounded-2xl p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="kicker">Three problems</h2>
            <p className="mt-1 text-sm text-muted">
              {solvedSet.size}/3 checked · stored on this device
            </p>
          </div>
        </div>
        <ul className="mt-4 space-y-2">
          {pack.problems.map((prob) => {
            const on = solvedSet.has(prob.id);
            const open = openId === prob.id;
            const solution = solutions[prob.id];
            return (
              <li key={prob.id}>
                <div className="rounded-xl border border-[var(--line)]">
                  <div className="flex items-start gap-3 px-3 py-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <input
                        id={`solved-${prob.id}`}
                        type="checkbox"
                        checked={on}
                        onChange={() => setEntry(toggleSolved(slug, prob.id))}
                        className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[var(--saffron)]"
                        aria-label={`Mark ${prob.title} as solved`}
                      />
                      <div className="min-w-0 flex-1">
                        <a
                          href={prob.url}
                          target="_blank"
                          rel="noreferrer"
                          className="font-medium text-paper hover:text-saffron"
                        >
                          {prob.title}
                          <span className="ml-1.5 font-mono text-[11px] font-normal text-muted">
                            open ↗
                          </span>
                        </a>
                        <p className="mt-0.5 font-mono text-[11px] text-muted">
                          {prob.difficulty}
                        </p>
                      </div>
                    </div>
                    {prob.hasSolution ? (
                      <button
                        type="button"
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${
                          open ? "bg-saffron text-ink" : "text-muted hover:text-paper"
                        }`}
                        onClick={() => openSolution(prob.id)}
                        aria-expanded={open}
                      >
                        {open ? "Hide" : "Solution"}
                      </button>
                    ) : null}
                  </div>
                  {open && loadingId === prob.id && solution === undefined ? (
                    <p className="border-t border-[var(--line)] px-3 py-4 text-sm text-muted sm:px-4">
                      Loading solution…
                    </p>
                  ) : null}
                  {open && solution ? (
                    <ProblemSolutionPanel
                      problemId={prob.id}
                      title={prob.title}
                      solution={solution}
                      lang={lang}
                      setLang={setLang}
                    />
                  ) : null}
                  {open && solution === null && loadingId !== prob.id ? (
                    <p className="border-t border-[var(--line)] px-3 py-4 text-sm text-muted sm:px-4">
                      Couldn’t load this solution.{" "}
                      <button
                        type="button"
                        className="text-saffron hover:underline"
                        onClick={() => {
                          setSolutions((prev) => {
                            const next = { ...prev };
                            delete next[prob.id];
                            return next;
                          });
                          fetchSolution(prob.id);
                        }}
                      >
                        Try again
                      </button>
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="button"
          className={`btn ${entry.mark === "done" ? "btn-primary" : "btn-ghost"} min-h-10 px-4`}
          onClick={() => setEntry(setMark(slug, entry.mark === "done" ? "unset" : "done"))}
        >
          {entry.mark === "done" ? "Marked got it" : "Got it"}
        </button>
        <button
          type="button"
          className={`btn ${entry.mark === "review" ? "btn-primary" : "btn-ghost"} min-h-10 px-4`}
          onClick={() => setEntry(setMark(slug, "review"))}
        >
          Review in 2 days
        </button>
        {entry.mark === "review" ? (
          <p className="text-sm text-muted">
            {due
              ? "Due now — sit with the template from memory."
              : `Due ${new Date(entry.reviewAt ?? 0).toLocaleDateString()}`}
          </p>
        ) : null}
        {entry.mark === "done" ? (
          <p className="text-sm text-jade">Parked. Uncheck Got it if it wobbles.</p>
        ) : null}
      </div>
    </section>
  );
}

function ProblemSolutionPanel({
  problemId,
  title,
  solution,
  lang,
  setLang,
}: {
  problemId: string;
  title: string;
  solution: ProblemSolution;
  lang: TemplateLang;
  setLang: (l: TemplateLang) => void;
}) {
  return (
    <div className="space-y-4 border-t border-[var(--line)] px-3 py-4 sm:px-4">
      {solution.approach ? (
        <p className="text-sm leading-7 text-paper/85">{solution.approach}</p>
      ) : null}
      {solution.frames.length ? (
        <div className="min-w-0">
          <p className="kicker mb-3">Walkthrough</p>
          <PatternPlayer key={problemId} frames={solution.frames} />
        </div>
      ) : null}
      <div>
        <p className="kicker mb-3">Optimal solution</p>
        <CodeRunner
          lang={lang}
          setLang={(l) => {
            setLang(l);
            window.localStorage.setItem(LANG_KEY, l);
          }}
          initialCode={solution.templates[lang]}
          resetKey={`${problemId}-${lang}`}
          compilerLink={{ label: title }}
          hint="Opens in the code lab with this solution loaded. Add a call + print if you only see a function."
        />
      </div>
    </div>
  );
}
