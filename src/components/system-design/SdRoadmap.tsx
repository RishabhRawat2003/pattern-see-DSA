"use client";

import Link from "next/link";
import { useReducedMotion, useScroll, useSpring, type Variants } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

/* ─────────────────────────── data shapes (serializable) ─────────────────────────── */

export type RoadmapDay = {
  slug: string;
  day: number;
  title: string;
  summary: string;
  sectionIds: string[];
};

export type RoadmapWeek = {
  id: number;
  title: string;
  short: string;
  focus: string;
  outcome: string;
  days: RoadmapDay[];
};

/* ─────────────────────────── progress (localStorage) ─────────────────────────── */

const FLAGS_EVENT = "patternsee-sd-flags";
const SEP = "\u0001";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(FLAGS_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(FLAGS_EVENT, cb);
  };
}

function parse(raw: string): Record<string, boolean> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    return {};
  }
}

type DayState = { done: number; total: number; status: "new" | "started" | "done" };

/** Reads every day's "explored sections" flags written by the day pages. */
function useRoadmapProgress(weeks: RoadmapWeek[]) {
  const days = useMemo(() => weeks.flatMap((w) => w.days), [weeks]);
  // A joined string is a stable snapshot, so useSyncExternalStore doesn't loop.
  const raw = useSyncExternalStore(
    subscribe,
    () => days.map((d) => window.localStorage.getItem(`patternsee-sd-progress:${d.slug}`) ?? "").join(SEP),
    () => "",
  );

  return useMemo(() => {
    const parts = raw ? raw.split(SEP) : [];
    const byDay = new Map<string, DayState>();
    days.forEach((d, i) => {
      const flags = parse(parts[i] ?? "");
      const done = d.sectionIds.filter((id) => flags[id]).length;
      const total = d.sectionIds.length;
      byDay.set(d.slug, {
        done,
        total,
        status: total > 0 && done >= total ? "done" : done > 0 ? "started" : "new",
      });
    });
    const completeDays = days.filter((d) => byDay.get(d.slug)?.status === "done").length;
    const touched = days.some((d) => byDay.get(d.slug)?.status !== "new");
    const next =
      days.find((d) => byDay.get(d.slug)?.status === "started") ??
      days.find((d) => byDay.get(d.slug)?.status === "new") ??
      days[0];
    return { byDay, completeDays, totalDays: days.length, touched, next };
  }, [raw, days]);
}

/* ─────────────────────────── shared motion ─────────────────────────── */

const EASE = [0.22, 1, 0.36, 1] as const;

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
};

const REVEAL_TAGS = { div: motion.div, section: motion.section, li: motion.li };

/** Fades its children up once they scroll into view (static under reduced motion). */
export function Reveal({
  children,
  className,
  delay = 0,
  as = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "section" | "li";
}) {
  const reduce = useReducedMotion();
  const Tag = REVEAL_TAGS[as];
  return (
    <Tag
      className={className}
      initial={reduce ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount: 0.25 }}
      variants={{
        hidden: fadeUp.hidden,
        show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE, delay } },
      }}
    >
      {children}
    </Tag>
  );
}

/* ─────────────────────────── hero CTA (progress-aware) ─────────────────────────── */

export function SdContinue({ weeks }: { weeks: RoadmapWeek[] }) {
  const p = useRoadmapProgress(weeks);
  const nextWeek = weeks.find((w) => w.days.some((d) => d.slug === p.next.slug));
  const allDone = p.completeDays === p.totalDays;
  const label = !p.touched
    ? "Start Week 1 · Day 1"
    : allDone
      ? "Revisit Week 1 · Day 1"
      : `Continue W${nextWeek?.id} · D${p.next.day}`;
  const href = `/system-design/${allDone ? weeks[0].days[0].slug : p.next.slug}`;
  const pct = Math.round((p.completeDays / Math.max(1, p.totalDays)) * 100);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
      <Link href={href} className="btn btn-primary group min-h-11 w-full sm:w-auto">
        {label}
        <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5">
          →
        </span>
      </Link>
      <div className="flex min-w-0 items-center gap-3 sm:pl-1">
        <div
          className="h-1.5 w-28 overflow-hidden rounded-full bg-paper/10"
          role="progressbar"
          aria-label="Days completed"
          aria-valuemin={0}
          aria-valuemax={p.totalDays}
          aria-valuenow={p.completeDays}
        >
          <motion.div
            className="h-full rounded-full bg-jade"
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: EASE }}
          />
        </div>
        <p className="font-mono text-[11px] text-muted">
          {p.touched ? `${p.completeDays}/${p.totalDays} days done` : `${p.totalDays} days · 8 weeks`}
        </p>
      </div>
    </div>
  );
}

/* ─────────────────────────── small pieces ─────────────────────────── */

function Ring({ value, size = 28, active }: { value: number; size?: number; active?: boolean }) {
  const r = (size - 4) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(244,236,225,0.1)" strokeWidth={2.5} />
      <motion.circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={value >= 1 ? "var(--jade)" : active ? "var(--saffron)" : "rgba(232,177,90,0.7)"}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeDasharray={c}
        initial={false}
        animate={{ strokeDashoffset: c * (1 - Math.min(1, value)) }}
        transition={{ duration: 0.8, ease: EASE }}
      />
    </svg>
  );
}

function StatusDot({ s }: { s: DayState | undefined }) {
  if (s?.status === "done") {
    return (
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-jade/20 text-jade" aria-hidden>
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2.2}>
          <path d="M3.5 8.5l3 3 6-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className="relative grid h-6 w-6 shrink-0 place-items-center" aria-hidden>
      <Ring value={s && s.total ? s.done / s.total : 0} size={24} />
    </span>
  );
}

/* ─────────────────────────── main roadmap ─────────────────────────── */

const STEPS = [
  {
    n: "01",
    title: "See the path",
    body: "Every section has a live demo — replication lag, cache stampedes, sagas, geo search — not slide decks.",
  },
  {
    n: "02",
    title: "Name the trade-off",
    body: "Each day ends with checkpoints, so you can explain when you would (and would not) use an idea.",
  },
  {
    n: "03",
    title: "Answer out loud",
    body: "Interview prompts per day, and Week 8 puts it all together on real design problems.",
  },
];

export function SdRoadmap({ weeks }: { weeks: RoadmapWeek[] }) {
  const reduce = useReducedMotion();
  const progress = useRoadmapProgress(weeks);
  const [active, setActive] = useState(weeks[0]?.id ?? 1);
  const railRef = useRef<HTMLDivElement>(null);

  // Scroll-linked rail fill (a direct readout of scroll position, not autonomous motion).
  const { scrollYProgress } = useScroll({ target: railRef, offset: ["start 65%", "end 65%"] });
  const fill = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });

  // Scrollspy: highlight the week whose header crosses the upper-middle of the viewport.
  useEffect(() => {
    const els = weeks
      .map((w) => document.getElementById(`week-${w.id}`))
      .filter((e): e is HTMLElement => Boolean(e));
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(Number(hit.target.id.replace("week-", "")));
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [weeks]);

  const weekProgress = (w: RoadmapWeek) => {
    let done = 0;
    let total = 0;
    for (const d of w.days) {
      const s = progress.byDay.get(d.slug);
      done += s?.done ?? 0;
      total += s?.total ?? 0;
    }
    return { value: total ? done / total : 0, daysDone: w.days.filter((d) => progress.byDay.get(d.slug)?.status === "done").length };
  };

  return (
    <>
      {/* How you learn */}
      <section className="mt-20 border-t border-[var(--line)] pt-12 sm:mt-24 sm:pt-14">
        <Reveal>
          <p className="kicker">How you learn</p>
          <h2 className="display mt-3 text-2xl text-paper sm:text-3xl">Concept, then trade-offs, then practice.</h2>
        </Reveal>
        <motion.ol
          className="mt-10 grid gap-4 sm:grid-cols-3"
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
          variants={stagger}
        >
          {STEPS.map((s) => (
            <motion.li
              key={s.n}
              variants={fadeUp}
              className="surface relative min-w-0 overflow-hidden rounded-2xl p-5 sm:p-6"
            >
              <span aria-hidden className="display pointer-events-none absolute -right-2 -top-4 text-[5.5rem] leading-none text-paper/[0.04]">
                {s.n}
              </span>
              <p className="font-mono text-[11px] text-saffron">{s.n}</p>
              <h3 className="mt-3 text-[16px] font-semibold text-paper">{s.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{s.body}</p>
            </motion.li>
          ))}
        </motion.ol>
      </section>

      {/* Syllabus */}
      <section className="mt-20 sm:mt-24" aria-labelledby="syllabus-title">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="kicker">The syllabus</p>
            <h2 id="syllabus-title" className="display mt-3 text-3xl text-paper sm:text-4xl">
              Eight weeks, forty days.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-muted">
              From latency and CAP to sagas and a full job-portal capstone. Progress saves in this browser as you explore.
            </p>
          </div>
          <p className="font-mono text-[11px] text-muted">
            <span className="text-jade">{progress.completeDays}</span> / {progress.totalDays} days complete
          </p>
        </Reveal>

        {/* Mobile / tablet week grid (no horizontal scroll) */}
        <motion.ol
          className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:hidden"
          aria-label="Jump to week"
          initial={reduce ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: 0.2 }}
          variants={stagger}
        >
          {weeks.map((w) => {
            const wp = weekProgress(w);
            return (
              <motion.li key={w.id} variants={fadeUp}>
                <a
                  href={`#week-${w.id}`}
                  className="surface surface-hover flex min-h-12 items-center gap-2.5 rounded-xl px-3 py-2.5"
                >
                  <Ring value={wp.value} size={26} />
                  <span className="min-w-0">
                    <span className="block font-mono text-[10px] text-saffron">Week {w.id}</span>
                    <span className="block text-[13px] leading-snug text-paper">{w.short}</span>
                  </span>
                </a>
              </motion.li>
            );
          })}
        </motion.ol>

        <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-14">
          {/* Sticky week index (desktop) */}
          <nav aria-label="Weeks" className="hidden lg:block">
            <ol className="sticky top-28 space-y-1">
              {weeks.map((w) => {
                const wp = weekProgress(w);
                const isActive = active === w.id;
                return (
                  <li key={w.id}>
                    <a
                      href={`#week-${w.id}`}
                      aria-current={isActive ? "location" : undefined}
                      className={`relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 transition-colors ${
                        isActive ? "text-paper" : "text-muted hover:text-paper"
                      }`}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="sd-roadmap-active"
                          className="absolute inset-0 rounded-xl border border-saffron/30 bg-saffron/[0.07]"
                          transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34 }}
                        />
                      ) : null}
                      <span className="relative">
                        <Ring value={wp.value} size={26} active={isActive} />
                      </span>
                      <span className="relative min-w-0 flex-1">
                        <span className={`block font-mono text-[10px] ${isActive ? "text-saffron" : "text-muted"}`}>
                          W{w.id} · {wp.daysDone}/{w.days.length}
                        </span>
                        <span className="block truncate text-[13px]">{w.short}</span>
                      </span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </nav>

          {/* Timeline */}
          <div ref={railRef} className="relative min-w-0">
            {/* rail */}
            <div aria-hidden className="absolute bottom-6 left-[15px] top-2 w-px bg-[var(--line)] sm:left-[19px]" />
            <motion.div
              aria-hidden
              className="absolute bottom-6 left-[15px] top-2 w-px origin-top bg-gradient-to-b from-saffron via-saffron to-jade sm:left-[19px]"
              style={reduce ? { scaleY: 1, opacity: 0.5 } : { scaleY: fill }}
            />

            <ol className="space-y-16 sm:space-y-20">
              {weeks.map((w) => {
                const wp = weekProgress(w);
                const isActive = active === w.id;
                return (
                  <li
                    key={w.id}
                    id={`week-${w.id}`}
                    aria-labelledby={`week-${w.id}-title`}
                    className="relative scroll-mt-28 pl-11 sm:pl-14"
                  >
                    {/* rail node */}
                    <motion.span
                      aria-hidden
                      className="absolute left-0 top-1 grid h-8 w-8 place-items-center rounded-full border bg-ink font-mono text-[11px] sm:h-10 sm:w-10 sm:text-xs"
                      initial={false}
                      animate={{
                        borderColor: wp.value >= 1 ? "rgba(111,191,154,0.8)" : isActive ? "rgba(232,177,90,0.9)" : "rgba(244,236,225,0.14)",
                        color: wp.value >= 1 ? "#6fbf9a" : isActive ? "#e8b15a" : "rgba(185,171,153,0.9)",
                        scale: isActive && !reduce ? 1.08 : 1,
                        boxShadow: isActive ? "0 0 0 6px rgba(232,177,90,0.08)" : "0 0 0 0 rgba(232,177,90,0)",
                      }}
                      transition={{ duration: 0.35 }}
                    >
                      {String(w.id).padStart(2, "0")}
                    </motion.span>

                    <motion.div
                      initial={reduce ? false : "hidden"}
                      whileInView="show"
                      viewport={{ once: true, amount: 0.15 }}
                      variants={stagger}
                    >
                      <motion.div variants={fadeUp} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                        <p className="kicker">Week {w.id}</p>
                        <p className="font-mono text-[11px] text-muted">
                          {wp.daysDone > 0 ? (
                            <span className="text-jade">{wp.daysDone}/{w.days.length} days done</span>
                          ) : (
                            `${w.days.length} days · ${w.days.reduce((n, d) => n + d.sectionIds.length, 0)} sections`
                          )}
                        </p>
                      </motion.div>
                      <motion.h3
                        variants={fadeUp}
                        id={`week-${w.id}-title`}
                        className="display mt-2 text-[1.75rem] leading-tight text-paper sm:text-4xl"
                      >
                        {w.title}
                      </motion.h3>
                      <motion.p variants={fadeUp} className="mt-2 max-w-2xl text-sm leading-6 text-muted">
                        {w.outcome}
                      </motion.p>

                      <ol className="mt-6 space-y-2">
                        {w.days.map((d) => {
                          const s = progress.byDay.get(d.slug);
                          const statusText =
                            s?.status === "done" ? "complete" : s?.status === "started" ? `${s.done} of ${s.total} sections explored` : "not started";
                          return (
                            <motion.li key={d.slug} variants={fadeUp}>
                              <Link
                                href={`/system-design/${d.slug}`}
                                aria-label={`Day ${d.day}: ${d.title} — ${statusText}`}
                                className="group flex min-h-14 items-center gap-3 rounded-xl border border-[var(--line)] bg-paper/[0.02] px-3.5 py-3 transition-[border-color,background-color,transform] duration-200 hover:-translate-y-px hover:border-saffron/40 hover:bg-saffron/[0.04] sm:gap-4 sm:px-5"
                              >
                                <StatusDot s={s} />
                                <span className="font-mono text-[11px] text-saffron">D{String(d.day).padStart(2, "0")}</span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-[15px] text-paper">{d.title}</span>
                                  <span className="mt-0.5 hidden truncate text-xs text-muted sm:block">{d.summary}</span>
                                </span>
                                <span className="hidden shrink-0 font-mono text-[11px] text-muted md:block">
                                  {s?.status === "started" ? `${s.done}/${s.total}` : `${d.sectionIds.length} demos`}
                                </span>
                                <span
                                  aria-hidden
                                  className="shrink-0 text-muted transition-[color,transform] duration-200 group-hover:translate-x-1 group-hover:text-saffron"
                                >
                                  →
                                </span>
                              </Link>
                            </motion.li>
                          );
                        })}
                      </ol>
                    </motion.div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

    </>
  );
}
