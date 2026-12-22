"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoShell } from "./DemoShell";
import { Caption, Segmented, Stat, Stats } from "./kit";

type Strat = "rolling" | "bluegreen" | "canary";
const STEPS = 6;
const POOL = 6;

/** For each step returns instances (v1/v2) and % of traffic on v2. */
function plan(s: Strat, step: number) {
  if (s === "rolling") {
    const v2 = step;
    return { v1: POOL - v2, v2, idle: 0, v2Traffic: (v2 / POOL) * 100 };
  }
  if (s === "bluegreen") {
    if (step === 0) return { v1: POOL, v2: 0, idle: 0, v2Traffic: 0 };
    if (step < 3) return { v1: POOL, v2: Math.min(POOL, step * 3), idle: 0, v2Traffic: 0 };
    if (step < 6) return { v1: POOL, v2: POOL, idle: 0, v2Traffic: 100 };
    return { v1: 0, v2: POOL, idle: 0, v2Traffic: 100 };
  }
  const pct = [0, 5, 5, 25, 50, 100, 100][step];
  const v2 = step === 0 ? 0 : step >= 6 ? POOL : Math.max(1, Math.round((pct / 100) * POOL));
  const v1 = step >= 6 ? 0 : v2 === 0 ? POOL : Math.max(1, POOL - v2 + 1);
  return { v1, v2, idle: 0, v2Traffic: pct };
}

const LABELS: Record<Strat, string[]> = {
  rolling: ["All v1", "Replace 1", "Replace 2", "Replace 3", "Replace 4", "Replace 5", "All v2"],
  bluegreen: ["Blue live", "Start green", "Green ready", "Switch traffic", "Watch", "Watch", "Retire blue"],
  canary: ["All v1", "Canary 5%", "Watch 5%", "Widen 25%", "Widen 50%", "100%", "Retire v1"],
};

const STEP_NOTE: Record<Strat, string> = {
  rolling: "Health checks gate each replaced instance. No extra servers, but v1 and v2 serve users side by side — both must be compatible with the same database.",
  bluegreen: "Green is fully built and tested before any traffic moves. Switching (and switching back) is one load-balancer change, but you pay for two fleets.",
  canary: "A small slice of real traffic tests v2. If its error rate rises, roll back before most users notice.",
};

export function DeployDemo() {
  const reduce = useReducedMotion();
  const [s, setS] = useState<Strat>("canary");
  const [step, setStep] = useState(1);
  const [buggy, setBuggy] = useState(false);
  const p = plan(s, step);
  const peakFleet = Math.max(
    ...Array.from({ length: STEPS + 1 }, (_, i) => {
      const q = plan(s, i);
      return q.v1 + q.v2;
    }),
  );
  const errRate = 0.2 + (buggy ? (p.v2Traffic / 100) * 6 : 0);
  const usersHit = buggy ? p.v2Traffic : 0;

  const instances = [
    ...Array.from({ length: p.v1 }, () => "v1"),
    ...Array.from({ length: p.v2 }, () => "v2"),
  ];

  return (
    <DemoShell title="Deployment routing · ship v2 safely">
      <div className="flex flex-col gap-2.5">
        <Segmented
          label="Strategy"
          value={s}
          onChange={(v) => {
            setS(v);
            setStep(1);
          }}
          options={[
            { value: "rolling", label: "Rolling" },
            { value: "bluegreen", label: "Blue-green" },
            { value: "canary", label: "Canary" },
          ]}
        />
        <button
          type="button"
          role="switch"
          aria-checked={buggy}
          onClick={() => setBuggy((b) => !b)}
          className={`inline-flex min-h-9 w-fit cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs transition-colors ${
            buggy ? "border-rose-300/50 bg-rose-300/10 text-rose-300" : "border-[var(--line)] text-muted hover:text-paper"
          }`}
        >
          <span aria-hidden className={`h-2 w-2 rounded-full ${buggy ? "bg-rose-300" : "bg-paper/25"}`} />
          v2 has a bug
        </button>
      </div>

      <label className="mt-4 block">
        <span className="flex items-baseline justify-between font-mono text-xs">
          <span className="text-muted">Step {step} of {STEPS}</span>
          <span className="text-paper">{LABELS[s][step]}</span>
        </span>
        <input
          type="range"
          min={0}
          max={STEPS}
          value={step}
          onChange={(e) => setStep(Number(e.target.value))}
          className="mt-2 w-full cursor-pointer accent-[var(--saffron)]"
          aria-valuetext={LABELS[s][step]}
        />
      </label>

      <div className="mt-4">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted">
          Instances ({instances.length})
        </p>
        <div className="flex flex-wrap gap-1.5">
          {instances.map((v, i) => (
            <motion.span
              key={`${v}-${i}`}
              layout={!reduce}
              className={`grid h-9 w-12 place-items-center rounded-lg border font-mono text-xs ${
                v === "v2"
                  ? buggy
                    ? "border-rose-300/60 bg-rose-300/10 text-rose-300"
                    : "border-jade/60 bg-jade/10 text-jade"
                  : "border-sky/50 bg-sky/10 text-sky"
              }`}
            >
              {v}
            </motion.span>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-muted">Traffic split</p>
        <div className="flex h-4 overflow-hidden rounded-full bg-paper/[0.06]" aria-label={`${p.v2Traffic}% of traffic on v2`}>
          <motion.span className="h-full bg-sky/70" animate={{ width: `${100 - p.v2Traffic}%` }} transition={{ duration: reduce ? 0 : 0.3 }} />
          <motion.span className={`h-full ${buggy ? "bg-rose-300/80" : "bg-jade/80"}`} animate={{ width: `${p.v2Traffic}%` }} transition={{ duration: reduce ? 0 : 0.3 }} />
        </div>
        <p className="mt-1.5 font-mono text-xs text-muted">
          v1 {100 - p.v2Traffic}% · v2 {p.v2Traffic}%
        </p>
      </div>

      <Stats>
        <Stat label="Error rate" value={`${errRate.toFixed(1)}%`} tone={errRate > 1 ? "bad" : "good"} />
        <Stat label="Users on bad code" value={`${usersHit}%`} tone={usersHit > 10 ? "bad" : usersHit ? "warn" : "good"} />
        <Stat label="Peak fleet size" value={`${peakFleet} instances`} tone={peakFleet > POOL + 1 ? "warn" : "good"} />
      </Stats>

      <Caption tone={buggy && usersHit > 0 ? "bad" : undefined}>
        {buggy && usersHit > 0
          ? usersHit <= 5
            ? "The canary's error rate jumps. Roll back now — only 5% of users were affected."
            : `Errors climbed to ${errRate.toFixed(1)}% with ${usersHit}% of users on v2. ${s === "bluegreen" ? "Blue-green can flip back instantly, but everyone was hit." : "Catch it earlier next time."}`
          : STEP_NOTE[s]}
      </Caption>
    </DemoShell>
  );
}
