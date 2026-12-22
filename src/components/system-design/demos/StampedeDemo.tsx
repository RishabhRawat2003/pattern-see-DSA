"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoBtn, DemoShell } from "./DemoShell";
import { Caption, Segmented, Stat, Stats, useTicker } from "./kit";

type Mode = "none" | "singleflight" | "swr";

const REQUESTS = 24;
const LOAD_TICKS = 6; // DB query takes 6 ticks

type Req = { i: number; state: "waiting" | "db" | "served" | "stale" };

function simulate(mode: Mode, tick: number) {
  // requests arrive 4 per tick right after the hot key expired
  const arrived = Math.min(REQUESTS, tick * 4);
  const reqs: Req[] = [];
  let dbQueries = 0;
  let peakDb = 0;
  for (let i = 0; i < arrived; i++) {
    const at = Math.floor(i / 4);
    const age = tick - at;
    if (mode === "none") {
      dbQueries++;
      reqs.push({ i, state: age >= LOAD_TICKS ? "served" : "db" });
    } else if (mode === "singleflight") {
      if (i === 0) dbQueries++;
      // everyone waits for the single in-flight load (started at tick 0)
      reqs.push({ i, state: tick >= LOAD_TICKS ? "served" : i === 0 ? "db" : "waiting" });
    } else {
      if (i === 0) dbQueries++;
      // stale value served immediately; one background refresh
      reqs.push({ i, state: "stale" });
    }
  }
  for (let t = 0; t <= tick; t++) {
    const inFlight =
      mode === "none"
        ? Math.min(REQUESTS, t * 4) - Math.min(REQUESTS, Math.max(0, t - LOAD_TICKS + 1) * 4)
        : t < LOAD_TICKS
          ? 1
          : 0;
    peakDb = Math.max(peakDb, inFlight);
  }
  const served = reqs.filter((r) => r.state === "served" || r.state === "stale").length;
  return { reqs, dbQueries, peakDb, served };
}

const STYLE: Record<Req["state"], string> = {
  waiting: "border-sky/50 bg-sky/10 text-sky",
  db: "border-rose-300/60 bg-rose-300/15 text-rose-300",
  served: "border-jade/60 bg-jade/15 text-jade",
  stale: "border-saffron/60 bg-saffron/10 text-saffron",
};

export function StampedeDemo() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("none");
  const [tick, setTick] = useState(0);
  const [playing, setPlaying] = useState(false);
  const end = LOAD_TICKS + Math.ceil(REQUESTS / 4);

  useTicker(playing, reduce ? 150 : 450, () =>
    setTick((t) => {
      if (t >= end) {
        setPlaying(false);
        return t;
      }
      return t + 1;
    }),
  );

  const sim = simulate(mode, tick);
  const done = tick >= end;

  return (
    <DemoShell
      title="Hot key expires · 24 requests arrive"
      controls={
        <>
          <DemoBtn
            primary
            onClick={() => {
              setTick(0);
              setPlaying(true);
            }}
          >
            Expire key
          </DemoBtn>
          <DemoBtn
            onClick={() => {
              setTick(0);
              setPlaying(false);
            }}
          >
            Reset
          </DemoBtn>
        </>
      }
    >
      <Segmented
        label="Protection"
        value={mode}
        onChange={(m) => {
          setMode(m);
          setTick(0);
          setPlaying(false);
        }}
        options={[
          { value: "none", label: "None" },
          { value: "singleflight", label: "Single-flight" },
          { value: "swr", label: "Serve stale" },
        ]}
      />

      <ol className="mt-4 grid grid-cols-6 gap-1.5 sm:grid-cols-8" aria-label="Requests">
        {Array.from({ length: REQUESTS }, (_, i) => {
          const r = sim.reqs[i];
          return (
            <motion.li
              key={i}
              initial={false}
              animate={{ opacity: r ? 1 : 0.25 }}
              className={`rounded-md border px-1 py-1.5 text-center font-mono text-[11px] ${
                r ? STYLE[r.state] : "border-[var(--line)] text-muted"
              }`}
            >
              {r ? (r.state === "db" ? "DB" : r.state === "waiting" ? "wait" : r.state === "stale" ? "stale" : "ok") : `r${i + 1}`}
            </motion.li>
          );
        })}
      </ol>
      <p className="mt-2 flex flex-wrap gap-3 font-mono text-[11px] text-muted">
        <span className="text-rose-300">DB = querying database</span>
        <span className="text-sky">wait = joined in-flight load</span>
        <span className="text-saffron">stale = old value served</span>
        <span className="text-jade">ok = fresh value</span>
      </p>

      <Stats>
        <Stat label="DB queries" value={String(sim.dbQueries)} tone={sim.dbQueries > 3 ? "bad" : "good"} />
        <Stat label="Peak concurrent on DB" value={String(sim.peakDb)} tone={sim.peakDb > 3 ? "bad" : "good"} />
        <Stat label="Answered" value={`${sim.served} / ${REQUESTS}`} tone={done ? "good" : "neutral"} />
      </Stats>

      <Caption tone={done ? (mode === "none" ? "bad" : "good") : undefined}>
        {mode === "none"
          ? "Every request misses at once and runs the same expensive query. On a hot key this can take the database down — and slow queries make even more requests pile up."
          : mode === "singleflight"
            ? "Only the first miss queries the database; the rest wait on that one in-flight load and share its result. One query instead of 24."
            : "Requests keep getting the slightly old value instantly while one background refresh replaces it. Best when brief staleness is acceptable."}
      </Caption>
    </DemoShell>
  );
}
