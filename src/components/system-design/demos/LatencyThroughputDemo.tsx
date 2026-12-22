"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useRef, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";
import { useDemoVisible } from "./visibility";

type Load = "low" | "med" | "high";

const LOAD: Record<
  Load,
  { label: string; spawnMs: number; travelMs: number; queueSlots: number; p95: number; rps: number }
> = {
  low: { label: "Low", spawnMs: 720, travelMs: 1000, queueSlots: 0, p95: 95, rps: 42 },
  med: { label: "Med", spawnMs: 360, travelMs: 1300, queueSlots: 3, p95: 180, rps: 78 },
  high: { label: "High", spawnMs: 160, travelMs: 1900, queueSlots: 8, p95: 420, rps: 90 },
};

type Dot = { id: number; lane: number; born: number; hero: boolean };

export function LatencyThroughputDemo() {
  const reduce = useReducedMotion();
  const visible = useDemoVisible();
  const uid = useId().replace(/:/g, "");
  const [load, setLoad] = useState<Load>("med");
  const [playing, setPlaying] = useState(!reduce);
  const [now, setNow] = useState(0);
  const [dots, setDots] = useState<Dot[]>([]);
  const [completed, setCompleted] = useState(0);
  const seq = useRef(0);
  const dotsRef = useRef<Dot[]>([]);
  const travelRef = useRef(LOAD.med.travelMs);
  const cfg = LOAD[load];
  useEffect(() => {
    travelRef.current = cfg.travelMs;
  }, [cfg.travelMs]);

  const changeLoad = (l: Load) => {
    setLoad(l);
    dotsRef.current = [];
    setDots([]);
    setCompleted(0);
    seq.current = 0;
  };

  useEffect(() => {
    if (!playing || reduce || !visible) return;
    const spawn = window.setInterval(() => {
      seq.current += 1;
      const id = seq.current;
      const next = [
        ...dotsRef.current,
        {
          id,
          lane: ((id * 3) % 5) - 2,
          born: performance.now(),
          hero: id % 6 === 1,
        },
      ].slice(-20);
      dotsRef.current = next;
      setDots(next);
    }, cfg.spawnMs);
    return () => window.clearInterval(spawn);
  }, [playing, reduce, visible, cfg.spawnMs]);

  useEffect(() => {
    if (!playing || reduce || !visible) return;
    let raf = 0;
    let lastPrune = 0;
    const loop = (t: number) => {
      setNow(t);
      if (t - lastPrune > 80) {
        lastPrune = t;
        const travel = travelRef.current;
        const prev = dotsRef.current;
        const kept: Dot[] = [];
        let done = 0;
        for (const d of prev) {
          if (t - d.born >= travel) done += 1;
          else kept.push(d);
        }
        if (done || kept.length !== prev.length) {
          dotsRef.current = kept;
          setDots(kept);
          if (done) setCompleted((c) => c + done);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, reduce, visible]);

  return (
    <DemoShell
      title="Latency vs throughput under load"
      controls={
        <>
          {(["low", "med", "high"] as Load[]).map((l) => (
            <DemoBtn key={l} active={load === l} onClick={() => changeLoad(l)}>
              {LOAD[l].label}
            </DemoBtn>
          ))}
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="relative overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_50%_20%,rgba(232,177,90,0.09),transparent_60%)]">
        <svg viewBox="0 0 400 190" className="h-[210px] w-full sm:h-[250px]" aria-hidden>
          <defs>
            <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id={`${uid}-srv`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(232,177,90,0.22)" />
              <stop offset="100%" stopColor="rgba(232,177,90,0.06)" />
            </linearGradient>
          </defs>

          {[70, 90, 110].map((y) => (
            <g key={y}>
              <line x1="20" y1={y} x2="168" y2={y} stroke="rgba(244,236,225,0.07)" strokeWidth="12" strokeLinecap="round" />
              <line x1="232" y1={y} x2="380" y2={y} stroke="rgba(244,236,225,0.07)" strokeWidth="12" strokeLinecap="round" />
            </g>
          ))}

          <text x="20" y="32" fill="rgba(185,171,153,0.95)" fontSize="11" fontFamily="ui-monospace,monospace">
            clients
          </text>
          <text x="200" y="32" textAnchor="middle" fill="rgba(232,177,90,0.95)" fontSize="11" fontFamily="ui-monospace,monospace">
            API server
          </text>
          <text x="380" y="32" textAnchor="end" fill="rgba(185,171,153,0.95)" fontSize="11" fontFamily="ui-monospace,monospace">
            responses
          </text>

          <rect
            x="168"
            y="52"
            width="64"
            height="76"
            rx="14"
            fill={`url(#${uid}-srv)`}
            stroke="rgba(232,177,90,0.55)"
            strokeWidth="1.5"
          />
          <text x="200" y="86" textAnchor="middle" fill="#f4ece1" fontSize="14" fontFamily="Georgia,serif">
            srv
          </text>
          <text
            x="200"
            y="106"
            textAnchor="middle"
            fill={cfg.queueSlots ? "rgba(224,138,138,0.95)" : "rgba(111,191,154,0.95)"}
            fontSize="9"
            fontFamily="ui-monospace,monospace"
          >
            {cfg.queueSlots ? `queue ${cfg.queueSlots}` : "no queue"}
          </text>

          {Array.from({ length: cfg.queueSlots }, (_, i) => (
            <rect
              key={i}
              x={152}
              y={58 + i * 8}
              width={11}
              height={5.5}
              rx={1.5}
              fill="rgba(224,138,138,0.8)"
              opacity={0.55 + (i / Math.max(cfg.queueSlots, 1)) * 0.45}
            />
          ))}

          {dots.map((d) => {
            const age = Math.min(1, Math.max(0, (now - d.born) / cfg.travelMs));
            const goingOut = age > 0.42;
            const seg = goingOut ? (age - 0.42) / 0.58 : age / 0.42;
            const ease = seg * seg * (3 - 2 * seg);
            const y = 90 + d.lane * 14;
            const x = goingOut ? 232 + ease * 148 : 20 + ease * 148;
            const liveMs = Math.round(40 + (cfg.p95 - 40) * Math.max(age, 0.12));
            const color = d.hero ? "#e8b15a" : goingOut ? "#6fbf9a" : "#7eb4d4";
            return (
              <g key={d.id}>
                {d.hero ? (
                  <circle cx={x} cy={y} r="9" fill="rgba(232,177,90,0.18)" filter={`url(#${uid}-glow)`} />
                ) : null}
                <circle cx={x} cy={y} r={d.hero ? 5.5 : 3.4} fill={color} />
                {d.hero ? (
                  <text
                    x={x}
                    y={y - 12}
                    textAnchor="middle"
                    fill="#e8b15a"
                    fontSize="9"
                    fontFamily="ui-monospace,monospace"
                  >
                    {liveMs}ms
                  </text>
                ) : null}
              </g>
            );
          })}

          <text x="20" y="168" fill="rgba(185,171,153,0.8)" fontSize="10" fontFamily="ui-monospace,monospace">
            gold packet = one request (latency)
          </text>
          <text x="380" y="168" textAnchor="end" fill="rgba(185,171,153,0.8)" fontSize="10" fontFamily="ui-monospace,monospace">
            green exits = throughput
          </text>
        </svg>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Gauge
          label="Latency (tracked request)"
          value={`${cfg.p95} ms p95`}
          pct={Math.min(100, (cfg.p95 / 450) * 100)}
          tone={cfg.p95 > 250 ? "bad" : cfg.p95 > 120 ? "warn" : "good"}
          sub={cfg.queueSlots ? "Queue wait dominates the timer" : "Mostly pure service time"}
        />
        <Gauge
          label="Throughput"
          value={`${cfg.rps} RPS`}
          pct={Math.min(100, (cfg.rps / 100) * 100)}
          tone={load === "high" ? "warn" : "good"}
          sub={`${completed} responses finished this run`}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={load}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          {load === "low" &&
            "The gold packet crosses quickly. Throughput still has headroom — you can raise RPS without hurting latency much."}
          {load === "med" &&
            "More blue packets arrive. A red queue forms — the gold request waits, so p95 climbs while RPS keeps rising."}
          {load === "high" &&
            "The queue grows. Throughput flattens near capacity, but the gold timer keeps stretching — users feel slowness even when RPS looks high."}
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}

function Gauge({
  label,
  value,
  pct,
  tone,
  sub,
}: {
  label: string;
  value: string;
  pct: number;
  tone: "good" | "warn" | "bad";
  sub: string;
}) {
  const color =
    tone === "bad" ? "bg-rose-400" : tone === "warn" ? "bg-saffron" : "bg-jade";
  return (
    <div className="rounded-xl border border-[var(--line)] bg-paper/[0.03] p-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-mono text-[10px] uppercase tracking-wider text-muted">{label}</p>
        <motion.p
          key={value}
          initial={{ opacity: 0.4, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-mono text-sm text-paper"
        >
          {value}
        </motion.p>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-paper/10">
        <motion.div className={`h-full rounded-full ${color}`} animate={{ width: `${pct}%` }} transition={spring} />
      </div>
      <p className="mt-2 text-[11px] text-muted/85">{sub}</p>
    </div>
  );
}
