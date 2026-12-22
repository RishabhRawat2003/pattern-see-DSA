"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoShell } from "./DemoShell";
import { Caption, Code, Segmented, Stat, Stats, type Tone } from "./kit";

type Policy = "none" | "fixed" | "deadline";
type Search = "fast" | "slow";
const DEADLINE = 1000;
const AUTH = 300;
const SCALE = 2600;

type Bar = { label: string; start: number; end: number; tone: Tone; cut?: boolean; wasted?: number };

function plan(policy: Policy, search: Search) {
  const searchTime = search === "fast" ? 250 : 2000;
  const bars: Bar[] = [{ label: "auth", start: 0, end: AUTH, tone: "info" }];
  let respondAt: number;
  let result: string;
  let wasted = 0;
  if (search === "fast") {
    bars.push({ label: "search", start: AUTH, end: AUTH + searchTime, tone: "good" });
    respondAt = AUTH + searchTime + 20;
    result = "200 OK";
  } else if (policy === "none") {
    bars.push({ label: "search", start: AUTH, end: AUTH + searchTime, tone: "bad" });
    respondAt = AUTH + searchTime + 20;
    result = "200 — but the user left at 1000ms";
    wasted = respondAt - DEADLINE;
  } else if (policy === "fixed") {
    const end = AUTH + 1000;
    bars.push({ label: "search (own 1s timeout)", start: AUTH, end, tone: "warn", cut: true });
    respondAt = end + 20;
    result = "504 at 1320ms — client already gave up";
    wasted = respondAt - DEADLINE;
  } else {
    const end = DEADLINE - 20;
    bars.push({ label: "search (700ms budget)", start: AUTH, end, tone: "warn", cut: true });
    respondAt = DEADLINE;
    result = "Partial results / 504 exactly at the deadline";
  }
  bars.unshift({ label: "API request", start: 0, end: respondAt, tone: respondAt > DEADLINE ? "bad" : "good" });
  return { bars, respondAt, result, wasted };
}

const toneBg: Record<Tone, string> = {
  good: "bg-jade/70",
  warn: "bg-saffron/70",
  bad: "bg-rose-300/70",
  info: "bg-sky/70",
  neutral: "bg-paper/40",
};

const CODE: Record<Policy, string> = {
  none: "const res = await fetch(SEARCH_URL)   // waits forever",
  fixed: "const res = await fetch(SEARCH_URL, {\n  signal: AbortSignal.timeout(1000),   // fresh 1s, ignores caller\n})",
  deadline:
    "const remaining = deadline - Date.now()   // 700ms left\nconst res = await fetch(SEARCH_URL, {\n  signal: AbortSignal.timeout(remaining),\n  headers: { 'x-deadline': String(deadline) },\n})",
};

export function TimeoutDemo() {
  const reduce = useReducedMotion();
  const [policy, setPolicy] = useState<Policy>("deadline");
  const [search, setSearch] = useState<Search>("slow");
  const p = plan(policy, search);

  return (
    <DemoShell title={`Timeouts · client gives up after ${DEADLINE}ms`}>
      <div className="flex flex-col gap-2.5">
        <Segmented
          label="Search service"
          value={search}
          onChange={setSearch}
          options={[
            { value: "fast", label: "Healthy (250ms)" },
            { value: "slow", label: "Degraded (2s)" },
          ]}
        />
        <Segmented
          label="Timeout policy"
          value={policy}
          onChange={setPolicy}
          options={[
            { value: "none", label: "None" },
            { value: "fixed", label: "1s per call" },
            { value: "deadline", label: "Propagated deadline" },
          ]}
        />
      </div>

      <div className="relative mt-5 space-y-2.5" aria-label="Request timeline">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 z-10 border-l border-dashed border-rose-300/70"
          style={{ left: `calc(8.5rem + (100% - 8.5rem) * ${DEADLINE / SCALE})` }}
        >
          <span className="absolute -top-4 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] text-rose-300">
            client deadline
          </span>
        </div>
        {p.bars.map((b, i) => (
          <div key={`${policy}-${search}-${b.label}`} className="grid grid-cols-[8rem_1fr] items-center gap-2 text-xs">
            <span className="truncate text-paper/80">{b.label}</span>
            <span className="relative h-5 rounded bg-paper/[0.04]">
              <motion.span
                className={`absolute inset-y-0 rounded ${toneBg[b.tone]}`}
                style={{ left: `${(b.start / SCALE) * 100}%` }}
                initial={reduce ? false : { width: 0 }}
                animate={{ width: `${((b.end - b.start) / SCALE) * 100}%` }}
                transition={{ duration: 0.4, delay: reduce ? 0 : i * 0.15 }}
              />
              {b.cut ? (
                <span
                  className="absolute -top-0.5 font-mono text-[11px] text-rose-300"
                  style={{ left: `${(b.end / SCALE) * 100}%` }}
                  aria-label="aborted"
                >
                  ✕
                </span>
              ) : null}
            </span>
          </div>
        ))}
        <div className="grid grid-cols-[8rem_1fr] gap-2 font-mono text-[10px] text-muted">
          <span />
          <span className="flex justify-between">
            <span>0</span>
            <span>1.3s</span>
            <span>2.6s</span>
          </span>
        </div>
      </div>

      <Code className="mt-4">{CODE[policy]}</Code>

      <Stats>
        <Stat label="User waited" value={`${Math.min(p.respondAt, DEADLINE)}ms`} tone={p.respondAt > DEADLINE ? "bad" : "good"} hint={p.respondAt > DEADLINE ? "then saw an error" : undefined} />
        <Stat label="Result" value={p.result.split(" — ")[0].split(" at ")[0]} tone={search === "fast" ? "good" : policy === "deadline" ? "warn" : "bad"} />
        <Stat label="Work after give-up" value={`${p.wasted}ms`} tone={p.wasted ? "bad" : "good"} hint="threads and DB time nobody uses" />
      </Stats>

      <Caption>
        {search === "fast"
          ? "When everything is healthy, timeouts are invisible. They only matter on the bad day."
          : policy === "none"
            ? "The API waits 2.3s for search, long after the user gave up. Every waiting request holds a connection — this is how one slow dependency takes everything down."
            : policy === "fixed"
              ? "Search got a fresh 1s even though only 700ms remained, so the API kept working for 320ms after nobody was listening."
              : "Search is cancelled when the overall budget runs out. Remember: a timeout does not mean it failed — a write may have succeeded, so retry only with idempotency."}
      </Caption>
    </DemoShell>
  );
}
