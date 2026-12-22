"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useMemo, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";
import { useDemoVisible } from "./visibility";

type Preset = "small" | "mid" | "large";

const PRESETS: Record<Preset, { dau: number; reqPerUser: number; peak: number; latencyMs: number }> = {
  small: { dau: 10_000, reqPerUser: 10, peak: 2, latencyMs: 150 },
  mid: { dau: 100_000, reqPerUser: 20, peak: 3, latencyMs: 200 },
  large: { dau: 1_000_000, reqPerUser: 30, peak: 4, latencyMs: 250 },
};

export function TrafficEstimateDemo() {
  const reduce = useReducedMotion();
  const visible = useDemoVisible();
  const uid = useId().replace(/:/g, "");
  const [preset, setPreset] = useState<Preset>("mid");
  const [playing, setPlaying] = useState(!reduce);
  const [t, setT] = useState(0);
  const cfg = PRESETS[preset];

  const { avgRps, peakRps, concurrency, reads, writes } = useMemo(() => {
    const avg = (cfg.dau * cfg.reqPerUser) / 86_400;
    const peak = avg * cfg.peak;
    const conc = peak * (cfg.latencyMs / 1000);
    return {
      avgRps: avg,
      peakRps: peak,
      concurrency: conc,
      reads: peak * 0.85,
      writes: peak * 0.15,
    };
  }, [cfg]);

  useEffect(() => {
    if (!playing || reduce || !visible) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      setT((now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, reduce, visible, preset]);

  const hour = (t * 0.35) % 24;
  const diurnal = 0.55 + 0.45 * Math.sin(((hour - 6) / 24) * Math.PI * 2);
  const liveRps = avgRps * cfg.peak * Math.max(0.25, diurnal);

  return (
    <DemoShell
      title="Traffic · DAU → RPS → concurrency"
      controls={
        <>
          {(Object.keys(PRESETS) as Preset[]).map((p) => (
            <DemoBtn key={p} active={preset === p} onClick={() => setPreset(p)}>
              {p === "small" ? "10k DAU" : p === "mid" ? "100k DAU" : "1M DAU"}
            </DemoBtn>
          ))}
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_50%_0%,rgba(126,180,212,0.08),transparent_55%)]">
        <svg viewBox="0 0 420 220" className="h-[220px] w-full sm:h-[260px]" aria-hidden>
          <defs>
            <linearGradient id={`${uid}-bar`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="rgba(126,180,212,0.2)" />
              <stop offset="100%" stopColor="rgba(126,180,212,0.65)" />
            </linearGradient>
            <linearGradient id={`${uid}-peak`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="rgba(232,177,90,0.2)" />
              <stop offset="100%" stopColor="rgba(232,177,90,0.75)" />
            </linearGradient>
          </defs>

          <text x="210" y="22" textAnchor="middle" fill="rgba(185,171,153,0.9)" fontSize="11" fontFamily="ui-monospace,monospace">
            job portal · search · login · bookmarks
          </text>

          {/* formula strip */}
          <text x="24" y="48" fill="rgba(185,171,153,0.85)" fontSize="10" fontFamily="ui-monospace,monospace">
            {cfg.dau.toLocaleString("en-US")} DAU × {cfg.reqPerUser} req ÷ 86400
          </text>

          {/* day curve bars */}
          {Array.from({ length: 24 }, (_, h) => {
            const wave = 0.55 + 0.45 * Math.sin(((h - 6) / 24) * Math.PI * 2);
            const barH = Math.round((20 + wave * 70) * 100) / 100;
            const x = 28 + h * 15;
            const isNow = Math.floor(hour) === h;
            return (
              <motion.rect
                key={h}
                x={x}
                width="11"
                rx="2"
                fill={isNow ? `url(#${uid}-peak)` : `url(#${uid}-bar)`}
                initial={false}
                animate={{ y: 170 - barH, height: barH, opacity: isNow ? 1 : 0.55 }}
                transition={spring}
              />
            );
          })}

          <text x="28" y="188" fill="rgba(185,171,153,0.7)" fontSize="9" fontFamily="ui-monospace,monospace">
            0h
          </text>
          <text x="200" y="188" textAnchor="middle" fill="rgba(185,171,153,0.7)" fontSize="9" fontFamily="ui-monospace,monospace">
            diurnal traffic
          </text>
          <text x="380" y="188" textAnchor="end" fill="rgba(185,171,153,0.7)" fontSize="9" fontFamily="ui-monospace,monospace">
            24h
          </text>

          {/* live needle */}
          <text x="210" y="208" textAnchor="middle" fill="#e8b15a" fontSize="11" fontFamily="ui-monospace,monospace">
            now ≈ {Math.round(liveRps)} RPS · peak target {Math.round(peakRps)}
          </text>
        </svg>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Avg RPS" value={fmt(avgRps)} tone="good" />
        <Stat label={`Peak (×${cfg.peak})`} value={fmt(peakRps)} tone="warn" />
        <Stat label="Peak concurrency" value={`~${Math.ceil(concurrency)}`} tone="warn" />
        <Stat label="Read / write" value={`${Math.round(reads)}/${Math.round(writes)}`} tone="good" />
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={preset}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          Avg RPS = DAU × req/user ÷ 86 400. Peak ≈ avg × {cfg.peak}. Concurrency ≈ peak RPS ×{" "}
          {cfg.latencyMs}ms. Size for peak, not the daily average.
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}

function fmt(n: number) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  if (n >= 100) return String(Math.round(n));
  return n.toFixed(1);
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "good" | "warn" | "bad";
}) {
  const color =
    tone === "bad" ? "text-rose-300" : tone === "warn" ? "text-saffron" : "text-jade";
  return (
    <div className="rounded-xl border border-[var(--line)] bg-paper/[0.03] px-3 py-2.5">
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted">{label}</p>
      <motion.p
        key={value}
        initial={{ opacity: 0.4, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mt-1 font-mono text-sm ${color}`}
      >
        {value}
      </motion.p>
    </div>
  );
}
