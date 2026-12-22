"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useMemo, useState } from "react";
import { DemoShell } from "./DemoShell";
import { C, Caption, MONO, Segmented, Stage, Stat, Stats, prand } from "./kit";

type Strat = "fixed" | "expo" | "jitter";
const CLIENTS = 60;
const BUCKET = 0.5; // seconds per bar
const SPAN = 16;
const OUTAGE_END = 3;
const CAPACITY = 12; // successful requests per bucket once healthy
const MAX_ATTEMPTS = 12;
const BASE = 1;
const MAX_DELAY = 4;
const THRASH = 1.5; // load above CAPACITY × THRASH collapses throughput

function delay(s: Strat, attempt: number, client: number) {
  if (s === "fixed") return 1;
  const cap = Math.min(MAX_DELAY, BASE * 2 ** attempt);
  if (s === "expo") return cap;
  return prand(client * 97 + attempt * 13) * cap; // full jitter
}

function simulate(s: Strat) {
  const buckets = Math.ceil(SPAN / BUCKET);
  const load = new Array<number>(buckets).fill(0);
  const ok = new Array<number>(buckets).fill(0);
  type C = { next: number; attempt: number; done: boolean; gaveUp: boolean };
  const cs: C[] = Array.from({ length: CLIENTS }, (_, i) => ({
    next: prand(i) * 0.4,
    attempt: 0,
    done: false,
    gaveUp: false,
  }));
  let calls = 0;
  let peakAfter = 0;
  let allDoneAt: number | null = null;
  for (let b = 0; b < buckets; b++) {
    const t0 = b * BUCKET;
    const here = cs.filter((c) => !c.done && !c.gaveUp && c.next < t0 + BUCKET);
    load[b] = here.length;
    calls += here.length;
    // Healthy service handles CAPACITY per bucket; when hammered far beyond it, it thrashes.
    const healthy = t0 >= OUTAGE_END;
    if (healthy) peakAfter = Math.max(peakAfter, here.length);
    const served = !healthy ? 0 : here.length > CAPACITY * THRASH ? Math.floor(CAPACITY / 4) : CAPACITY;
    here.forEach((c, i) => {
      c.attempt++;
      if (i < served) {
        c.done = true;
        ok[b]++;
      } else if (c.attempt >= MAX_ATTEMPTS) {
        c.gaveUp = true;
      } else {
        c.next = c.next + Math.max(0.05, delay(s, c.attempt, cs.indexOf(c)));
      }
    });
    if (allDoneAt === null && cs.every((c) => c.done || c.gaveUp)) allDoneAt = t0 + BUCKET;
  }
  return {
    load,
    ok,
    calls,
    allDoneAt,
    gaveUp: cs.filter((c) => c.gaveUp).length,
    served: cs.filter((c) => c.done).length,
    peakAfter,
  };
}

const X0 = 20;
const W = 384;
const H = 110;
const TOP = 16;

export function RetryDemo() {
  const reduce = useReducedMotion();
  const [s, setS] = useState<Strat>("fixed");
  const sim = useMemo(() => simulate(s), [s]);
  const bw = W / sim.load.length;
  const yMax = Math.max(CLIENTS, ...sim.load);
  const y = (v: number) => TOP + H - (v / yMax) * H;

  return (
    <DemoShell title={`Retries after a ${OUTAGE_END}s outage · ${CLIENTS} clients`}>
      <Segmented
        label="Retry policy"
        value={s}
        onChange={setS}
        options={[
          { value: "fixed", label: "Every 1s" },
          { value: "expo", label: "Exponential" },
          { value: "jitter", label: "Exponential + jitter" },
        ]}
      />

      <Stage className="mt-3" glow="rose">
        <svg viewBox="0 0 420 150" className="h-auto w-full" role="img" aria-label={`Peak load after recovery: ${sim.peakAfter} requests per half second`}>
          <rect x={X0} y={TOP} width={(OUTAGE_END / SPAN) * W} height={H} fill="rgba(224,138,138,0.08)" />
          <text x={X0 + 4} y={TOP + 12} fill={C.rose} fontSize={9} fontFamily={MONO}>outage</text>
          <line x1={X0} x2={X0 + W} y1={y(CAPACITY)} y2={y(CAPACITY)} stroke={C.jade} strokeDasharray="4 4" />
          <text x={X0 + W} y={y(CAPACITY) - 4} textAnchor="end" fill={C.jade} fontSize={9} fontFamily={MONO}>capacity</text>
          {sim.load.map((v, i) => (
            <g key={`${s}-${i}`}>
              <motion.rect
                x={X0 + i * bw + 1}
                width={bw - 2}
                rx={1.5}
                fill={v > CAPACITY * THRASH ? C.rose : v > CAPACITY ? C.saffron : C.sky}
                opacity={0.75}
                initial={reduce ? { y: y(v), height: TOP + H - y(v) } : { y: TOP + H, height: 0 }}
                animate={{ y: y(v), height: TOP + H - y(v) }}
                transition={{ duration: 0.3, delay: reduce ? 0 : i * 0.012 }}
              />
              {sim.ok[i] ? (
                <rect x={X0 + i * bw + 1} width={bw - 2} y={y(sim.ok[i])} height={TOP + H - y(sim.ok[i])} fill={C.jade} opacity={0.9} rx={1.5} />
              ) : null}
            </g>
          ))}
          {[0, 4, 8, 12, 16].map((t) => (
            <text key={t} x={X0 + (t / SPAN) * W} y={142} textAnchor="middle" fill={C.muted} fontSize={9} fontFamily={MONO}>{t}s</text>
          ))}
        </svg>
      </Stage>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted" aria-label="Legend">
        <li><span className="text-sky">■</span> attempts</li>
        <li><span className="text-jade">■</span> succeeded</li>
        <li><span className="text-rose-300">■</span> overload — service thrashes</li>
      </ul>

      <Stats>
        <Stat label="Total calls" value={sim.calls} tone={sim.calls > 400 ? "bad" : sim.calls > 250 ? "warn" : "good"} />
        <Stat label="Peak after recovery" value={`${sim.peakAfter} / 0.5s`} tone={sim.peakAfter > CAPACITY * THRASH ? "bad" : "good"} hint={`capacity ${CAPACITY}`} />
        <Stat
          label={`Served within ${SPAN}s`}
          value={`${sim.served}/${CLIENTS}`}
          tone={sim.served === CLIENTS ? "good" : "bad"}
          hint={sim.gaveUp ? `${sim.gaveUp} gave up after ${MAX_ATTEMPTS} tries` : sim.allDoneAt ? `all done at ${sim.allDoneAt.toFixed(1)}s` : "still retrying"}
        />
      </Stats>

      <Caption>
        {s === "fixed"
          ? "Everyone retries on the same beat. When the service comes back, all 60 hit it at once, it thrashes, and clients burn through their attempts and give up."
          : s === "expo"
            ? "Backoff cuts the number of calls, but every client waits exactly the same time — the herd stays synchronized and keeps overwhelming the service."
            : "Full jitter picks a random delay up to the backoff cap. The herd spreads out under the capacity line, so every client is served with the fewest calls."}
      </Caption>
    </DemoShell>
  );
}
