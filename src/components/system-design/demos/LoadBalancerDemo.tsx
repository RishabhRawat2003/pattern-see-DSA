"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoBtn, DemoShell } from "./DemoShell";
import { Caption, Segmented, Stat, Stats, useTicker } from "./kit";

type Algo = "rr" | "least" | "weighted";

/** Ticks a server needs per request: s2 is a slow, noisy-neighbour box. */
const COST = [1, 3, 1];
const WEIGHTED_SEQ = [0, 2, 0, 1, 2, 0, 2]; // weights 3 : 1 : 3
const NAMES = ["app-1", "app-2 (slow)", "app-3"];

type Sim = {
  queue: number[];
  progress: number[];
  served: number[];
  rr: number;
  w: number;
  ticks: number;
};

const fresh = (): Sim => ({ queue: [0, 0, 0], progress: [0, 0, 0], served: [0, 0, 0], rr: 0, w: 0, ticks: 0 });

export function LoadBalancerDemo() {
  const reduce = useReducedMotion();
  const [algo, setAlgo] = useState<Algo>("rr");
  const [down, setDown] = useState(false);
  const [sim, setSim] = useState<Sim>(fresh);
  const [playing, setPlaying] = useState(!reduce);

  const tick = () =>
    setSim((p) => {
      const s: Sim = {
        queue: [...p.queue],
        progress: [...p.progress],
        served: [...p.served],
        rr: p.rr,
        w: p.w,
        ticks: p.ticks + 1,
      };
      const healthy = [0, 1, 2].filter((i) => !(down && i === 2));
      // 2 new requests per tick
      for (let r = 0; r < 2; r++) {
        let target: number;
        if (algo === "least") {
          target = healthy.reduce((best, i) => (s.queue[i] < s.queue[best] ? i : best), healthy[0]);
        } else if (algo === "weighted") {
          do {
            target = WEIGHTED_SEQ[s.w % WEIGHTED_SEQ.length];
            s.w++;
          } while (!healthy.includes(target));
        } else {
          do {
            target = s.rr % 3;
            s.rr++;
          } while (!healthy.includes(target));
        }
        s.queue[target]++;
      }
      // each server works on its head-of-queue request
      for (let i = 0; i < 3; i++) {
        if (down && i === 2) {
          s.queue[i] = Math.max(0, s.queue[i] - 2); // draining finishes in-flight work
          continue;
        }
        if (s.queue[i] > 0) {
          s.progress[i]++;
          if (s.progress[i] >= COST[i]) {
            s.progress[i] = 0;
            s.queue[i]--;
            s.served[i]++;
          }
        }
      }
      // two fast servers finish an extra request each tick (capacity 2/tick)
      for (const i of [0, 2]) {
        if (!(down && i === 2) && s.queue[i] > 0) {
          s.queue[i]--;
          s.served[i]++;
        }
      }
      return s;
    });

  useTicker(playing, 450, tick);

  const restart = () => setSim(fresh());
  const maxQ = Math.max(12, ...sim.queue);
  const worstWait = Math.max(
    ...sim.queue.map((q, i) => (down && i === 2 ? 0 : q * (i === 1 ? 3 : 0.5))),
  );

  return (
    <DemoShell
      title="Load balancing · three targets, one slow"
      controls={
        <>
          <DemoBtn primary={!playing} onClick={() => setPlaying((v) => !v)}>
            {playing ? "Pause" : "Play"}
          </DemoBtn>
          <DemoBtn onClick={restart}>Reset</DemoBtn>
        </>
      }
    >
      <div className="flex flex-col gap-2.5">
        <Segmented
          label="Algorithm"
          value={algo}
          onChange={(a) => {
            setAlgo(a);
            restart();
          }}
          options={[
            { value: "rr", label: "Round robin" },
            { value: "least", label: "Least connections" },
            { value: "weighted", label: "Weighted 3:1:3" },
          ]}
        />
        <button
          type="button"
          role="switch"
          aria-checked={down}
          onClick={() => setDown((d) => !d)}
          className={`inline-flex min-h-9 w-fit cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs transition-colors ${
            down ? "border-rose-300/50 bg-rose-300/10 text-rose-300" : "border-[var(--line)] text-muted hover:text-paper"
          }`}
        >
          <span aria-hidden className={`h-2 w-2 rounded-full ${down ? "bg-rose-300" : "bg-jade"}`} />
          {down ? "app-3 failing health checks — draining" : "Fail app-3 health check"}
        </button>
      </div>

      <ul className="mt-4 space-y-3" aria-label="Active connections per server">
        {sim.queue.map((q, i) => {
          const out = down && i === 2;
          const tone = out ? "bg-paper/25" : q > 8 ? "bg-rose-300" : q > 4 ? "bg-saffron" : "bg-jade";
          return (
            <li key={NAMES[i]} className="grid grid-cols-[6.5rem_1fr_4.5rem] items-center gap-3 text-xs">
              <span className={out ? "text-muted line-through" : "text-paper/85"}>{NAMES[i]}</span>
              <span className="h-3 overflow-hidden rounded-full bg-paper/[0.06]">
                <motion.span
                  className={`block h-full rounded-full ${tone}`}
                  animate={{ width: `${(q / maxQ) * 100}%` }}
                  transition={{ duration: reduce ? 0 : 0.3 }}
                />
              </span>
              <span className="text-right font-mono text-muted">
                {q} active
              </span>
            </li>
          );
        })}
      </ul>

      <Stats>
        <Stat label="Served" value={sim.served.join(" / ")} hint="app-1 / app-2 / app-3" />
        <Stat label="Worst queue wait" value={`~${worstWait.toFixed(1)} ticks`} tone={worstWait > 12 ? "bad" : worstWait > 5 ? "warn" : "good"} />
        <Stat label="Healthy targets" value={down ? "2 of 3" : "3 of 3"} tone={down ? "warn" : "good"} />
      </Stats>

      <Caption>
        {algo === "rr"
          ? "Round robin gives app-2 a third of traffic even though it is three times slower — its queue keeps growing."
          : algo === "least"
            ? "Least connections sends new work to whoever has the fewest in flight, so the slow server naturally gets less."
            : "Weights fix it when you know capacity up front — but they do not react if a server slows down later."}
        {down ? " With app-3 out, the remaining targets absorb its share." : ""}
      </Caption>
    </DemoShell>
  );
}
