"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useMemo, useState } from "react";
import { DemoShell } from "./DemoShell";
import { C, Caption, MONO, Segmented, Stage, Stat, Stats } from "./kit";

type Strategy = "poll2" | "poll8" | "long";
const SPAN = 40; // seconds shown
const EVENTS = [3.2, 4.1, 13.5, 24.8, 33.6];
const LONG_TIMEOUT = 15;

type Req = { start: number; end: number; data: boolean };

function simulate(s: Strategy) {
  const reqs: Req[] = [];
  const seenAt: number[] = [];
  if (s === "long") {
    let t = 0;
    let next = 0;
    while (t < SPAN) {
      const ev = EVENTS.find((e, i) => i >= next && e >= t);
      const end = ev !== undefined && ev <= t + LONG_TIMEOUT ? ev : t + LONG_TIMEOUT;
      const got = EVENTS.filter((e, i) => i >= next && e <= end);
      got.forEach((e) => seenAt.push(end + 0.1 - e));
      next += got.length;
      reqs.push({ start: t, end: Math.min(end, SPAN), data: got.length > 0 });
      t = end + 0.3;
    }
  } else {
    const every = s === "poll2" ? 2 : 8;
    let next = 0;
    for (let t = every; t <= SPAN; t += every) {
      const got = EVENTS.filter((e, i) => i >= next && e <= t);
      got.forEach((e) => seenAt.push(t - e));
      next += got.length;
      reqs.push({ start: t - 0.15, end: t, data: got.length > 0 });
    }
  }
  const avgDelay = seenAt.length ? seenAt.reduce((a, b) => a + b, 0) / seenAt.length : 0;
  return { reqs, avgDelay, empty: reqs.filter((r) => !r.data).length };
}

const X0 = 20;
const W = 380;
const x = (t: number) => X0 + (t / SPAN) * W;

export function PollingDemo() {
  const reduce = useReducedMotion();
  const [s, setS] = useState<Strategy>("poll2");
  const sim = useMemo(() => simulate(s), [s]);

  return (
    <DemoShell title="Polling vs long polling · 40 seconds of a job status page">
      <Segmented
        label="Client"
        value={s}
        onChange={setS}
        options={[
          { value: "poll2", label: "Poll every 2s" },
          { value: "poll8", label: "Poll every 8s" },
          { value: "long", label: "Long poll (15s timeout)" },
        ]}
      />

      <Stage className="mt-3">
        <svg viewBox="0 0 420 150" className="h-auto w-full" role="img" aria-label="Timeline of server events and client requests">
          <text x={X0} y={22} fill={C.muted} fontSize={10} fontFamily={MONO}>server updates</text>
          <line x1={X0} x2={X0 + W} y1={40} y2={40} stroke={C.faint} />
          {EVENTS.map((e) => (
            <g key={e}>
              <circle cx={x(e)} cy={40} r={5} fill={C.saffron} />
            </g>
          ))}

          <text x={X0} y={78} fill={C.muted} fontSize={10} fontFamily={MONO}>client requests</text>
          <line x1={X0} x2={X0 + W} y1={100} y2={100} stroke={C.faint} />
          {sim.reqs.map((r, i) => (
            <motion.rect
              key={`${s}-${i}`}
              x={x(r.start)}
              y={92}
              height={16}
              rx={3}
              fill={r.data ? "rgba(111,191,154,0.7)" : "rgba(126,180,212,0.35)"}
              stroke={r.data ? C.jade : C.sky}
              strokeWidth={0.8}
              initial={reduce ? { width: Math.max(3, x(r.end) - x(r.start)) } : { width: 0, opacity: 0 }}
              animate={{ width: Math.max(3, x(r.end) - x(r.start)), opacity: 1 }}
              transition={{ duration: 0.25, delay: reduce ? 0 : i * 0.03 }}
            />
          ))}
          {[0, 10, 20, 30, 40].map((t) => (
            <text key={t} x={x(t)} y={134} textAnchor="middle" fill={C.muted} fontSize={9} fontFamily={MONO}>
              {t}s
            </text>
          ))}
        </svg>
      </Stage>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted" aria-label="Legend">
        <li><span className="text-saffron">●</span> update happens</li>
        <li><span className="text-jade">■</span> response carried data</li>
        <li><span className="text-sky">■</span> empty response</li>
      </ul>

      <Stats>
        <Stat label="Requests" value={sim.reqs.length} tone={sim.reqs.length > 12 ? "warn" : "good"} />
        <Stat label="Empty responses" value={sim.empty} tone={sim.empty > 8 ? "bad" : "good"} />
        <Stat label="Avg update delay" value={`${sim.avgDelay.toFixed(1)}s`} tone={sim.avgDelay > 2 ? "warn" : "good"} />
      </Stats>

      <Caption>
        {s === "poll2"
          ? "Fresh updates, but most of the 20 requests come back empty. Multiply by every open tab."
          : s === "poll8"
            ? "Fewer requests, but users wait several seconds to see each change."
            : "The server holds each request until something happens (or 15s pass), so updates arrive almost instantly with few requests. The cost: one open connection per waiting client."}
      </Caption>
    </DemoShell>
  );
}
