"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useMemo, useState } from "react";
import { DemoShell } from "./DemoShell";
import { C, Caption, MONO, Segmented, Stage, Stat, Stats } from "./kit";

type Algo = "fixed" | "log" | "counter" | "token" | "leaky";
const LIMIT = 5;
const WIN = 10;
const SPAN = 30;
const TIMES = [
  1, 2.5, 8.6, 9, 9.3, 9.6, 9.9, 10.1, 10.3, 10.5, 10.7, 10.9, 15, 21, 21.6, 22.2, 22.8, 23.4, 24, 24.6,
  28,
];

type Out = { t: number; ok: boolean; doneAt?: number };

function run(a: Algo): Out[] {
  const out: Out[] = [];
  const accepted: number[] = [];
  if (a === "fixed") {
    const counts = new Map<number, number>();
    for (const t of TIMES) {
      const w = Math.floor(t / WIN);
      const c = counts.get(w) ?? 0;
      const ok = c < LIMIT;
      if (ok) counts.set(w, c + 1);
      out.push({ t, ok });
    }
  } else if (a === "log") {
    for (const t of TIMES) {
      const inWin = accepted.filter((x) => x > t - WIN).length;
      const ok = inWin < LIMIT;
      if (ok) accepted.push(t);
      out.push({ t, ok });
    }
  } else if (a === "counter") {
    const counts = new Map<number, number>();
    for (const t of TIMES) {
      const w = Math.floor(t / WIN);
      const prev = counts.get(w - 1) ?? 0;
      const cur = counts.get(w) ?? 0;
      const est = prev * (1 - (t - w * WIN) / WIN) + cur;
      const ok = est < LIMIT;
      if (ok) counts.set(w, cur + 1);
      out.push({ t, ok });
    }
  } else if (a === "token") {
    let tokens = LIMIT;
    let last = 0;
    const rate = LIMIT / WIN;
    for (const t of TIMES) {
      tokens = Math.min(LIMIT, tokens + (t - last) * rate);
      last = t;
      const ok = tokens >= 1;
      if (ok) tokens -= 1;
      out.push({ t, ok });
    }
  } else {
    // leaky bucket: queue of 3, drains one request every 2s
    const DRAIN = WIN / LIMIT;
    const CAP = 3;
    let nextFree = 0;
    const queue: number[] = [];
    for (const t of TIMES) {
      while (queue.length && queue[0] <= t) queue.shift();
      const ok = queue.length < CAP;
      if (ok) {
        const doneAt = Math.max(t, nextFree) + DRAIN;
        nextFree = doneAt;
        queue.push(doneAt);
        out.push({ t, ok, doneAt });
      } else out.push({ t, ok });
    }
  }
  return out;
}

function maxInAnyWindow(ts: number[], span: number) {
  let best = 0;
  for (const s of ts) best = Math.max(best, ts.filter((x) => x >= s && x < s + span).length);
  return best;
}

const INFO: Record<Algo, { memory: string; note: string }> = {
  fixed: {
    memory: "1 counter",
    note: "Simple and cheap, but the counter resets at 10s: 5 requests just before and 5 just after the boundary all pass — 10 in about 2 seconds.",
  },
  log: {
    memory: "1 timestamp per request",
    note: "Exact: never more than 5 in any 10s span. The price is storing every timestamp, which grows with traffic.",
  },
  counter: {
    memory: "2 counters",
    note: "Weights the previous window's count by how much of it still overlaps. Nearly as accurate as the log for the cost of two counters.",
  },
  token: {
    memory: "tokens + last refill time",
    note: "Starts with a full bucket of 5 tokens that refills at 0.5/s. Bursts up to 5 pass, then requests are limited to the refill rate.",
  },
  leaky: {
    memory: "queue (cap 3)",
    note: "Requests queue and drain at a steady 1 every 2s. The output is perfectly smooth, but accepted requests wait (lines show the delay) and a full queue rejects.",
  },
};

const X0 = 16;
const W = 388;
const x = (t: number) => X0 + (t / SPAN) * W;

export function RateAlgoDemo() {
  const reduce = useReducedMotion();
  const [algo, setAlgo] = useState<Algo>("fixed");
  const out = useMemo(() => run(algo), [algo]);
  const acc = out.filter((o) => o.ok);
  const peak = maxInAnyWindow(acc.map((o) => o.doneAt ?? o.t), 2);

  return (
    <DemoShell title={`Rate-limit algorithms · ${LIMIT} per ${WIN}s, same traffic`}>
      <Segmented
        label="Algorithm"
        value={algo}
        onChange={setAlgo}
        options={[
          { value: "fixed", label: "Fixed window" },
          { value: "log", label: "Sliding log" },
          { value: "counter", label: "Sliding counter" },
          { value: "token", label: "Token bucket" },
          { value: "leaky", label: "Leaky bucket" },
        ]}
      />

      <Stage className="mt-3" glow="saffron">
        <svg viewBox="0 0 420 150" className="h-auto w-full" role="img" aria-label={`${acc.length} of ${out.length} requests accepted`}>
          {[0, 10, 20, 30].map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={20} y2={118} stroke={algo === "fixed" || algo === "counter" ? "rgba(232,177,90,0.35)" : C.faint} strokeDasharray="3 4" />
              <text x={x(t)} y={134} textAnchor="middle" fill={C.muted} fontSize={9} fontFamily={MONO}>{t}s</text>
            </g>
          ))}
          <text x={X0} y={34} fill={C.muted} fontSize={9} fontFamily={MONO}>accepted</text>
          <text x={X0} y={104} fill={C.muted} fontSize={9} fontFamily={MONO}>rejected</text>
          {out.map((o, i) => {
            const y = o.ok ? 52 : 86;
            return (
              <g key={`${algo}-${i}`}>
                {o.doneAt ? (
                  <line x1={x(o.t)} x2={x(o.doneAt)} y1={y} y2={y} stroke={C.sky} strokeWidth={1.5} opacity={0.7} />
                ) : null}
                <motion.circle
                  cx={x(o.t)}
                  cy={y}
                  r={4.5}
                  fill={o.ok ? C.jade : C.rose}
                  initial={reduce ? { cy: y } : { cy: 69, opacity: 0 }}
                  animate={{ cy: y, opacity: 1 }}
                  transition={{ duration: 0.3, delay: reduce ? 0 : i * 0.025 }}
                />
              </g>
            );
          })}
        </svg>
      </Stage>

      <Stats>
        <Stat label="Accepted" value={`${acc.length}/${out.length}`} tone="info" />
        <Stat label="Most in any 2s" value={peak} tone={peak > LIMIT ? "bad" : peak > 3 ? "warn" : "good"} hint={algo === "leaky" ? "by processing time" : "burst at the boundary"} />
        <Stat label="State per key" value={INFO[algo].memory} tone={algo === "log" ? "warn" : "good"} />
      </Stats>

      <Caption>{INFO[algo].note}</Caption>
    </DemoShell>
  );
}
