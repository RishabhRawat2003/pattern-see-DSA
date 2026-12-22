"use client";

import { useMemo, useState } from "react";
import { DemoShell } from "./DemoShell";
import { C, Caption, MONO, Segmented, Stat, Stats } from "./kit";

type Policy = "unbounded" | "bounded" | "shed";

const SECONDS = 60;
const BOUND = 600;

function simulate(arrival: number, workers: number, policy: Policy) {
  const perWorker = 20; // jobs/s per worker
  const service = workers * perWorker;
  let depth = 0;
  let rejected = 0;
  let shed = 0;
  const series: number[] = [];
  for (let t = 0; t < SECONDS; t++) {
    // a burst between 10s and 25s doubles arrivals
    const inRate = t >= 10 && t < 25 ? arrival * 2 : arrival;
    let incoming = inRate;
    if (policy === "shed" && depth > BOUND * 0.5) {
      // drop low-priority half when overloaded
      shed += incoming * 0.5;
      incoming *= 0.5;
    }
    depth += incoming;
    if (policy !== "unbounded" && depth > BOUND) {
      rejected += depth - BOUND;
      depth = BOUND;
    }
    depth = Math.max(0, depth - service);
    series.push(depth);
  }
  const peak = Math.max(...series);
  const wait = service ? peak / service : Infinity;
  return { series, peak, rejected, shed, service, wait };
}

export function BackpressureDemo() {
  const [arrival, setArrival] = useState(80);
  const [workers, setWorkers] = useState(4);
  const [policy, setPolicy] = useState<Policy>("unbounded");
  const sim = useMemo(() => simulate(arrival, workers, policy), [arrival, workers, policy]);

  const W = 400;
  const H = 120;
  const maxY = Math.max(BOUND * 1.2, sim.peak * 1.05);
  const pts = sim.series.map((d, i) => `${20 + (i / (SECONDS - 1)) * (W - 30)},${H - 10 - (d / maxY) * (H - 20)}`).join(" ");
  const boundY = H - 10 - (BOUND / maxY) * (H - 20);

  return (
    <DemoShell title="Queue depth over 60s · burst from 10s to 25s">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-xs text-muted">
          <span className="flex justify-between font-mono">
            <span>Arrival rate</span>
            <span className="text-paper">{arrival} jobs/s</span>
          </span>
          <input type="range" min={20} max={200} step={10} value={arrival} onChange={(e) => setArrival(Number(e.target.value))} className="min-h-8 accent-[var(--saffron)]" />
        </label>
        <label className="grid gap-1 text-xs text-muted">
          <span className="flex justify-between font-mono">
            <span>Workers (20 jobs/s each)</span>
            <span className="text-paper">{workers}</span>
          </span>
          <input type="range" min={1} max={12} step={1} value={workers} onChange={(e) => setWorkers(Number(e.target.value))} className="min-h-8 accent-[var(--saffron)]" />
        </label>
      </div>
      <div className="mt-3">
        <Segmented
          label="Overload policy"
          value={policy}
          onChange={setPolicy}
          options={[
            { value: "unbounded", label: "Unbounded queue" },
            { value: "bounded", label: `Bounded (${BOUND})` },
            { value: "shed", label: "Shed low priority" },
          ]}
        />
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 h-[130px] w-full" role="img" aria-label={`Queue depth peaks at ${Math.round(sim.peak)} jobs`}>
        <rect x={20 + (10 / 59) * (W - 30)} y={6} width={(15 / 59) * (W - 30)} height={H - 16} fill="rgba(232,177,90,0.07)" />
        <text x={22 + (10 / 59) * (W - 30)} y={16} fill={C.muted} fontSize={9} fontFamily={MONO}>burst 2×</text>
        {policy !== "unbounded" ? (
          <>
            <line x1={20} x2={W - 10} y1={boundY} y2={boundY} stroke={C.rose} strokeDasharray="4 3" />
            <text x={W - 12} y={boundY - 3} textAnchor="end" fill={C.rose} fontSize={9} fontFamily={MONO}>max {BOUND}</text>
          </>
        ) : null}
        <line x1={20} x2={W - 10} y1={H - 10} y2={H - 10} stroke={C.faint} />
        <polyline points={pts} fill="none" stroke={C.saffron} strokeWidth={2} strokeLinejoin="round" />
        <text x={20} y={H} fill={C.muted} fontSize={9} fontFamily={MONO}>0s</text>
        <text x={W - 10} y={H} textAnchor="end" fill={C.muted} fontSize={9} fontFamily={MONO}>60s</text>
      </svg>

      <Stats>
        <Stat label="Peak depth" value={`${Math.round(sim.peak)} jobs`} tone={sim.peak > BOUND ? "bad" : sim.peak > 100 ? "warn" : "good"} />
        <Stat label="Worst wait" value={Number.isFinite(sim.wait) ? `${sim.wait.toFixed(1)}s` : "∞"} tone={sim.wait > 10 ? "bad" : sim.wait > 2 ? "warn" : "good"} />
        <Stat
          label={policy === "shed" ? "Shed (low priority)" : "Rejected (429)"}
          value={`${Math.round(policy === "shed" ? sim.shed + sim.rejected : sim.rejected)}`}
          tone={sim.rejected + sim.shed > 0 ? "warn" : "good"}
        />
      </Stats>

      <Caption tone={sim.series[SECONDS - 1] > 0 && policy === "unbounded" ? "bad" : undefined}>
        {sim.service < arrival
          ? `Workers handle ${sim.service}/s but ${arrival}/s arrive even outside the burst — the queue grows forever. ${policy === "unbounded" ? "An unbounded queue just hides the problem until memory runs out." : "The bound pushes back on producers instead of failing silently."}`
          : sim.peak === 0
            ? "Capacity exceeds even the burst, so nothing ever waits."
            : policy === "unbounded"
              ? "The queue absorbs the burst and drains afterwards — exactly what queues are for, as long as average capacity exceeds average arrivals."
              : policy === "bounded"
                ? "A bounded queue caps waiting time: when full, producers get 429 / retry later instead of piling up work nobody will wait for."
                : "Load shedding drops low-priority work first so important jobs keep flowing during the burst."}
      </Caption>
    </DemoShell>
  );
}
