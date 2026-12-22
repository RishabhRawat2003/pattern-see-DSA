"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import Link from "next/link";
import {
  type KeyboardEvent,
  type ReactNode,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { SdSectionDemo } from "@/components/system-design/demos";
import { spring } from "@/components/viz/motion";
import type { SdDay, SdSection } from "@/lib/system-design/types";

type Pane = "learn" | "practice";
type Flags = Record<string, boolean>;

const FLAGS_EVENT = "patternsee-sd-flags";

function subscribeFlags(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(FLAGS_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(FLAGS_EVENT, cb);
  };
}

function parseFlags(raw: string | null): Flags {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Flags;
  } catch {
    return {};
  }
}

function useStoredFlags(key: string) {
  const raw = useSyncExternalStore(
    subscribeFlags,
    () => window.localStorage.getItem(key),
    () => null,
  );
  const flags = useMemo(() => parseFlags(raw), [raw]);

  const setFlags = (fn: (f: Flags) => Flags) => {
    const nextFlags = fn(parseFlags(window.localStorage.getItem(key)));
    window.localStorage.setItem(key, JSON.stringify(nextFlags));
    window.dispatchEvent(new Event(FLAGS_EVENT));
  };

  return [flags, setFlags] as const;
}

export function SdDayView({
  day,
  prev,
  next,
}: {
  day: SdDay;
  prev?: SdDay;
  next?: SdDay;
}) {
  const reduce = useReducedMotion();
  const [pane, setPane] = useState<Pane>("learn");
  const [sectionIdx, setSectionIdx] = useState(0);
  const [done, setDone] = useStoredFlags(`patternsee-sd-progress:${day.slug}`);
  const [checked, setChecked] = useStoredFlags(`patternsee-sd-checks:${day.slug}`);
  const [practiced, setPracticed] = useStoredFlags(
    `patternsee-sd-interview:${day.slug}`,
  );
  const stageRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const sections = useMemo(() => day.sections ?? [], [day.sections]);
  const section = sections[sectionIdx];
  const checkpoints = day.checkpoints ?? [];
  const questions = day.interviewQs ?? [];

  const doneCount = sections.filter((s) => done[s.id]).length;
  const checkCount = checkpoints.filter((_, i) => checked[i]).length;
  const practicedCount = questions.filter((_, i) => practiced[i]).length;
  const total = sections.length + checkpoints.length + questions.length;
  const overallPct = total
    ? Math.round(((doneCount + checkCount + practicedCount) / total) * 100)
    : 0;

  if (!day.ready || !sections.length || !section) {
    return (
      <div className="mt-10 rounded-2xl border border-dashed border-[var(--line)] px-6 py-14 text-center">
        <p className="kicker">Coming soon</p>
        <p className="mt-3 text-muted">
          Week {day.week} · Day {day.day} is on the roadmap. Content ships next.
        </p>
      </div>
    );
  }

  function scrollToStage() {
    const el = stageRef.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < 0) {
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }

  function goSection(i: number, markCurrent = true) {
    const nextI = Math.max(0, Math.min(sections.length - 1, i));
    const cur = sections[sectionIdx];
    if (markCurrent && cur && nextI > sectionIdx) {
      setDone((d) => ({ ...d, [cur.id]: true }));
    }
    setSectionIdx(nextI);
    setPane("learn");
  }

  function onTabKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    let to = -1;
    if (e.key === "ArrowRight") to = (i + 1) % sections.length;
    else if (e.key === "ArrowLeft") to = (i - 1 + sections.length) % sections.length;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = sections.length - 1;
    if (to < 0) return;
    e.preventDefault();
    goSection(to, false);
    tabRefs.current[to]?.focus();
  }

  const fade = {
    initial: reduce ? false : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: reduce ? { opacity: 0 } : { opacity: 0, y: -6 },
    transition: { duration: 0.18 },
  } as const;

  return (
    <div className="mt-10" ref={stageRef}>
      {/* Lesson toolbar */}
      <div className="sticky top-14 z-30 -mx-4 border-b border-[var(--line)] bg-[#100f0e]/90 px-4 py-3 backdrop-blur-md sm:top-[4.25rem] sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <div
            role="group"
            aria-label="Lesson mode"
            className="flex items-center gap-1 rounded-xl border border-[var(--line)] bg-paper/[0.03] p-1"
          >
            <ModeButton active={pane === "learn"} onClick={() => setPane("learn")}>
              Learn
              <span className="font-mono text-[11px] opacity-70">
                {doneCount}/{sections.length}
              </span>
            </ModeButton>
            <ModeButton
              active={pane === "practice"}
              onClick={() => setPane("practice")}
            >
              Practice
              <span className="font-mono text-[11px] opacity-70">
                {checkCount + practicedCount}/{checkpoints.length + questions.length}
              </span>
            </ModeButton>
          </div>

          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden font-mono text-xs text-muted sm:inline">
              Day progress
            </span>
            <div
              role="progressbar"
              aria-label="Day progress"
              aria-valuenow={overallPct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-1.5 w-20 overflow-hidden rounded-full bg-paper/10 sm:w-32"
            >
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-saffron to-jade"
                initial={false}
                animate={{ width: `${overallPct}%` }}
                transition={reduce ? { duration: 0 } : spring}
              />
            </div>
            <span className="w-9 text-right font-mono text-xs text-paper/85">
              {overallPct}%
            </span>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {pane === "learn" ? (
          <motion.div key="learn" {...fade} className="mt-6">
            {/* Section stepper */}
            <div
              role="tablist"
              aria-label="Sections"
              className="viz-scroll -mx-1 flex gap-2 px-1 pb-1 sm:grid sm:overflow-visible"
              style={{ gridTemplateColumns: `repeat(${sections.length}, minmax(0, 1fr))` }}
            >
              {sections.map((s, i) => {
                const active = i === sectionIdx;
                const isDone = Boolean(done[s.id]);
                return (
                  <button
                    key={s.id}
                    ref={(el) => {
                      tabRefs.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`sd-tab-${s.id}`}
                    aria-selected={active}
                    aria-controls="sd-panel"
                    tabIndex={active ? 0 : -1}
                    onClick={() => goSection(i, false)}
                    onKeyDown={(e) => onTabKey(e, i)}
                    className={`group relative flex min-h-[3.5rem] w-[13rem] shrink-0 cursor-pointer items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-colors sm:w-auto ${
                      active
                        ? "border-saffron/50 bg-saffron/[0.08]"
                        : "border-[var(--line)] bg-paper/[0.02] hover:border-paper/20 hover:bg-paper/[0.04]"
                    }`}
                  >
                    <span
                      aria-hidden
                      className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border font-mono text-xs transition-colors ${
                        isDone
                          ? "border-jade bg-jade text-ink"
                          : active
                            ? "border-saffron text-saffron"
                            : "border-paper/20 text-muted"
                      }`}
                    >
                      {isDone ? <CheckIcon /> : i + 1}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-mono text-[11px] uppercase tracking-wider text-muted">
                        Section {i + 1}
                        {isDone ? <span className="sr-only"> (done)</span> : null}
                      </span>
                      <span
                        className={`block text-sm leading-snug ${
                          active ? "text-paper" : "text-paper/75 group-hover:text-paper"
                        }`}
                      >
                        {s.title}
                      </span>
                    </span>
                    {active ? (
                      <motion.span
                        layoutId="sd-step-underline"
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 h-0.5 bg-saffron"
                        transition={reduce ? { duration: 0 } : spring}
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            {/* Stage: copy | demo */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={section.id}
                {...fade}
                id="sd-panel"
                role="tabpanel"
                aria-labelledby={`sd-tab-${section.id}`}
                className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-10"
              >
                <SectionCopy
                  section={section}
                  index={sectionIdx}
                  total={sections.length}
                  explored={Boolean(done[section.id])}
                  onToggle={() =>
                    setDone((d) => ({ ...d, [section.id]: !d[section.id] }))
                  }
                />
                <div className="min-w-0 lg:sticky lg:top-40">
                  <SdSectionDemo week={day.week} sectionId={section.id} />
                </div>
              </motion.div>
            </AnimatePresence>

            {/* The other tabs' text, present in the HTML so search engines can read the whole lesson. */}
            <div hidden>
              {sections.map((s, i) =>
                i === sectionIdx ? null : (
                  <SectionCopy
                    key={s.id}
                    section={s}
                    index={i}
                    total={sections.length}
                    explored={Boolean(done[s.id])}
                    onToggle={() => setDone((d) => ({ ...d, [s.id]: !d[s.id] }))}
                  />
                ),
              )}
              {checkpoints.length ? (
                <>
                  <h2>Self-check</h2>
                  <ul>{checkpoints.map((c) => <li key={c}>{c}</li>)}</ul>
                </>
              ) : null}
              {questions.length ? (
                <>
                  <h2>Interview questions</h2>
                  <ol>{questions.map((q) => <li key={q}>{q}</li>)}</ol>
                </>
              ) : null}
            </div>

            {/* Section pager */}
            <div className="mt-10 flex items-center justify-between gap-3 border-t border-[var(--line)] pt-5">
              <button
                type="button"
                disabled={sectionIdx === 0}
                onClick={() => {
                  goSection(sectionIdx - 1, false);
                  scrollToStage();
                }}
                className="btn btn-ghost min-h-11 cursor-pointer disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ArrowIcon dir="left" />
                <span className="hidden sm:inline">Previous section</span>
                <span className="sm:hidden">Prev</span>
              </button>
              <span className="font-mono text-xs text-muted">
                {sectionIdx + 1} of {sections.length}
              </span>
              {sectionIdx < sections.length - 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    goSection(sectionIdx + 1);
                    scrollToStage();
                  }}
                  className="btn btn-primary min-h-11 cursor-pointer"
                >
                  <span className="hidden sm:inline">Next section</span>
                  <span className="sm:hidden">Next</span>
                  <ArrowIcon dir="right" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setDone((d) => ({ ...d, [section.id]: true }));
                    setPane("practice");
                    scrollToStage();
                  }}
                  className="btn btn-primary min-h-11 cursor-pointer"
                >
                  Start practice
                  <ArrowIcon dir="right" />
                </button>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div key="practice" {...fade} className="mt-8">
            <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
              {checkpoints.length ? (
                <PracticeCard
                  kicker="Self-check"
                  title="Can you do this without notes?"
                  count={checkCount}
                  total={checkpoints.length}
                >
                  <ul className="space-y-2">
                    {checkpoints.map((c, i) => {
                      const on = Boolean(checked[i]);
                      return (
                        <li key={c}>
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={on}
                            onClick={() =>
                              setChecked((p) => ({ ...p, [i]: !p[i] }))
                            }
                            className={`flex min-h-11 w-full cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors ${
                              on
                                ? "border-jade/35 bg-jade/[0.07]"
                                : "border-[var(--line)] bg-paper/[0.02] hover:border-paper/20"
                            }`}
                          >
                            <span
                              aria-hidden
                              className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors ${
                                on
                                  ? "border-jade bg-jade text-ink"
                                  : "border-paper/30 text-transparent"
                              }`}
                            >
                              <CheckIcon />
                            </span>
                            <span
                              className={`text-[15px] leading-6 ${
                                on ? "text-paper/60" : "text-paper/90"
                              }`}
                            >
                              {c}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </PracticeCard>
              ) : null}

              {questions.length ? (
                <PracticeCard
                  kicker="Interview room"
                  title="Answer out loud"
                  count={practicedCount}
                  total={questions.length}
                  note="Aim for ~2 minutes each: define the idea, name the trade-off, give a concrete example."
                >
                  <ol className="space-y-2">
                    {questions.map((q, i) => {
                      const on = Boolean(practiced[i]);
                      return (
                        <li
                          key={q}
                          className={`rounded-xl border px-4 py-3.5 transition-colors ${
                            on
                              ? "border-jade/30 bg-jade/[0.05]"
                              : "border-[var(--line)] bg-paper/[0.02]"
                          }`}
                        >
                          <div className="flex gap-3">
                            <span className="pt-0.5 font-mono text-xs text-saffron">
                              Q{i + 1}
                            </span>
                            <p className="min-w-0 flex-1 text-[15px] leading-6 text-paper/90">
                              {q}
                            </p>
                          </div>
                          <div className="mt-2 flex justify-end">
                            <button
                              type="button"
                              aria-pressed={on}
                              onClick={() =>
                                setPracticed((p) => ({ ...p, [i]: !p[i] }))
                              }
                              className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs transition-colors ${
                                on
                                  ? "bg-jade/15 text-jade"
                                  : "border border-[var(--line)] text-muted hover:text-paper"
                              }`}
                            >
                              {on ? <CheckIcon /> : null}
                              {on ? "Practiced" : "Mark practiced"}
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </PracticeCard>
              ) : null}
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={() => setPane("learn")}
                className="btn btn-ghost min-h-11 cursor-pointer"
              >
                <ArrowIcon dir="left" />
                Back to sections
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Day navigation */}
      <nav
        aria-label="Day navigation"
        className="mt-14 grid gap-3 border-t border-[var(--line)] pt-8 sm:grid-cols-2"
      >
        {prev ? (
          <DayLink day={prev} label="Previous day" dir="left" />
        ) : (
          <span className="hidden sm:block" />
        )}
        {next ? <DayLink day={next} label="Next day" dir="right" /> : null}
      </nav>
    </div>
  );
}

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors ${
        active ? "bg-saffron text-ink" : "text-muted hover:text-paper"
      }`}
    >
      {children}
    </button>
  );
}

function SectionCopy({
  section,
  index,
  total,
  explored,
  onToggle,
}: {
  section: SdSection;
  index: number;
  total: number;
  explored: boolean;
  onToggle: () => void;
}) {
  return (
    <article className="min-w-0">
      <p className="font-mono text-xs text-saffron">
        {String(index + 1).padStart(2, "0")}
        <span className="text-muted"> / {String(total).padStart(2, "0")}</span>
      </p>
      <h2 className="display mt-2 text-[clamp(1.6rem,3.2vw,2.25rem)] leading-[1.1] text-paper">
        {section.title}
      </h2>

      <p className="mt-5 text-base leading-7 text-paper/85">{section.lead}</p>

      <h3 className="mt-8 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
        Key ideas
      </h3>
      <ul className="mt-3 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {section.bullets.map((b) => (
          <li key={b} className="flex gap-3 py-3">
            <span
              aria-hidden
              className="mt-[0.6rem] h-1.5 w-1.5 shrink-0 rounded-full bg-saffron"
            />
            <span className="text-[15px] leading-7 text-paper/85">{b}</span>
          </li>
        ))}
      </ul>

      {section.example ? (
        <aside className="mt-6 flex gap-3 rounded-xl border border-sky/20 bg-sky/[0.05] p-4">
          <span aria-hidden className="mt-0.5 text-sky">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3Z" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-sky">
              In practice
            </p>
            <p className="mt-1.5 text-[15px] leading-7 text-paper/80">
              {section.example}
            </p>
          </div>
        </aside>
      ) : null}

      <button
        type="button"
        role="checkbox"
        aria-checked={explored}
        onClick={onToggle}
        className={`mt-6 inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-4 text-sm transition-colors ${
          explored
            ? "border-jade/40 bg-jade/10 text-jade"
            : "border-[var(--line)] text-paper/80 hover:border-paper/25 hover:text-paper"
        }`}
      >
        <span
          aria-hidden
          className={`grid h-5 w-5 place-items-center rounded-md border ${
            explored ? "border-jade bg-jade text-ink" : "border-paper/30 text-transparent"
          }`}
        >
          <CheckIcon />
        </span>
        I&apos;ve got this section
      </button>
    </article>
  );
}

function PracticeCard({
  kicker,
  title,
  count,
  total,
  note,
  children,
}: {
  kicker: string;
  title: string;
  count: number;
  total: number;
  note?: string;
  children: ReactNode;
}) {
  const pct = total ? (count / total) * 100 : 0;
  return (
    <section className="surface rounded-2xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="kicker">{kicker}</p>
          <h2 className="display mt-2 text-2xl text-paper">{title}</h2>
        </div>
        <span className="shrink-0 rounded-full border border-[var(--line)] px-2.5 py-1 font-mono text-xs text-paper/85">
          {count}/{total}
        </span>
      </div>
      <div className="mt-4 h-1 overflow-hidden rounded-full bg-paper/10" aria-hidden>
        <div
          className="h-full rounded-full bg-jade transition-[width] duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
      {note ? <p className="mt-4 text-sm leading-6 text-muted">{note}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function DayLink({
  day,
  label,
  dir,
}: {
  day: SdDay;
  label: string;
  dir: "left" | "right";
}) {
  const right = dir === "right";
  return (
    <Link
      href={`/system-design/${day.slug}`}
      className={`surface surface-hover group flex min-h-[4.5rem] items-center gap-4 rounded-2xl px-5 py-4 ${
        right ? "sm:flex-row-reverse sm:text-right" : ""
      }`}
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--line)] text-muted transition-colors group-hover:border-saffron/50 group-hover:text-saffron">
        <ArrowIcon dir={dir} />
      </span>
      <span className="min-w-0">
        <span className="block font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
          {label} · W{day.week}D{day.day}
        </span>
        <span className="mt-1 block text-[15px] text-paper transition-colors group-hover:text-saffron">
          {day.title}
        </span>
      </span>
    </Link>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}

function ArrowIcon({ dir }: { dir: "left" | "right" }) {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {dir === "right" ? <path d="M3 8h10M9 4l4 4-4 4" /> : <path d="M13 8H3M7 4 3 8l4 4" />}
    </svg>
  );
}
