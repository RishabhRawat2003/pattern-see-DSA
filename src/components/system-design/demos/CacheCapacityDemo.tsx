"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useMemo, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";
import { useDemoVisible } from "./visibility";

type Hit = "low" | "mid" | "high";

const HITS: Record<Hit, { ratio: number; label: string; entries: number }> = {
  low: { ratio: 0.4, label: "40% hit", entries: 20_000 },
  mid: { ratio: 0.8, label: "80% hit", entries: 100_000 },
  high: { ratio: 0.95, label: "95% hit", entries: 250_000 },
};

const ENTRY_BYTES = 2 * 1024; // 2 KB key+value+meta
const RPS = 70;

export function CacheCapacityDemo() {
  const reduce = useReducedMotion();
  const visible = useDemoVisible();
  const uid = useId().replace(/:/g, "");
  const [hit, setHit] = useState<Hit>("mid");
  const [playing, setPlaying] = useState(!reduce);
  const [t, setT] = useState(0);
  const [stats, setStats] = useState({ hits: 0, misses: 0 });
  const cfg = HITS[hit];

  const memBytes = useMemo(() => cfg.entries * ENTRY_BYTES, [cfg.entries]);
  const missRps = RPS * (1 - cfg.ratio);
  const hitRps = RPS * cfg.ratio;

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
  }, [playing, reduce, visible, hit]);

  useEffect(() => {
    if (!playing || reduce || !visible) return;
    const id = window.setInterval(() => {
      setStats((s) => {
        const isHit = Math.random() < cfg.ratio;
        return {
          hits: s.hits + (isHit ? 1 : 0),
          misses: s.misses + (isHit ? 0 : 1),
        };
      });
    }, 180);
    return () => window.clearInterval(id);
  }, [playing, reduce, visible, cfg.ratio]);

  return (
    <DemoShell
      title="Working set · hit ratio · DB load"
      controls={
        <>
          {(Object.keys(HITS) as Hit[]).map((h) => (
            <DemoBtn key={h} active={hit === h} onClick={() => {
              setHit(h);
              setStats({ hits: 0, misses: 0 });
            }}>
              {HITS[h].label}
            </DemoBtn>
          ))}
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_50%_0%,rgba(111,191,154,0.08),transparent_55%)]">
        <svg viewBox="0 0 420 220" className="h-[220px] w-full sm:h-[260px]" aria-hidden>
          <defs>
            <linearGradient id={`${uid}-cache`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(111,191,154,0.3)" />
              <stop offset="100%" stopColor="rgba(111,191,154,0.08)" />
            </linearGradient>
            <linearGradient id={`${uid}-db`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(224,138,138,0.28)" />
              <stop offset="100%" stopColor="rgba(224,138,138,0.08)" />
            </linearGradient>
            <filter id={`${uid}-glow`}>
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <text x="210" y="22" textAnchor="middle" fill="rgba(185,171,153,0.9)" fontSize="11" fontFamily="ui-monospace,monospace">
            {cfg.entries.toLocaleString("en-US")} hot keys × 2 KB
          </text>

          {/* clients */}
          <text x="36" y="60" fill="rgba(185,171,153,0.8)" fontSize="9" fontFamily="ui-monospace,monospace">
            {RPS} RPS
          </text>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={40} cy={80 + i * 22} r="7" fill="rgba(126,180,212,0.2)" stroke="#7eb4d4" />
          ))}

          {/* cache box */}
          <motion.rect
            x="100"
            y="55"
            width="120"
            height="110"
            rx="14"
            fill={`url(#${uid}-cache)`}
            stroke="rgba(111,191,154,0.55)"
            strokeWidth="1.75"
            animate={{ scale: [1, 1.01, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <text x="160" y="80" textAnchor="middle" fill="#f4ece1" fontSize="12" fontFamily="Georgia,serif">
            Cache
          </text>
          <text x="160" y="100" textAnchor="middle" fill="#6fbf9a" fontSize="10" fontFamily="ui-monospace,monospace">
            {fmtBytes(memBytes)}
          </text>
          <text x="160" y="118" textAnchor="middle" fill="rgba(185,171,153,0.85)" fontSize="9" fontFamily="ui-monospace,monospace">
            working set
          </text>
          {/* fill level = hit ratio metaphor */}
          <rect x="118" y="130" width="84" height="20" rx="4" fill="rgba(244,236,225,0.08)" />
          <motion.rect
            x="118"
            y="130"
            height="20"
            rx="4"
            fill="#6fbf9a"
            opacity={0.55}
            initial={false}
            animate={{ width: 84 * cfg.ratio }}
            transition={spring}
          />
          <text x="160" y="144" textAnchor="middle" fill="#f4ece1" fontSize="9" fontFamily="ui-monospace,monospace">
            {Math.round(cfg.ratio * 100)}% hit
          </text>

          {/* DB */}
          <motion.rect
            x="280"
            y="70"
            width="100"
            height="80"
            rx="14"
            fill={`url(#${uid}-db)`}
            stroke="rgba(224,138,138,0.55)"
            animate={{
              opacity: 0.7 + (1 - cfg.ratio) * 0.3,
            }}
          />
          <text x="330" y="105" textAnchor="middle" fill="#f4ece1" fontSize="12" fontFamily="Georgia,serif">
            DB
          </text>
          <text x="330" y="125" textAnchor="middle" fill="#e08a8a" fontSize="10" fontFamily="ui-monospace,monospace">
            ~{missRps.toFixed(0)} QPS
          </text>

          {/* flying requests */}
          {Array.from({ length: 8 }, (_, i) => {
            const phase = (t * 0.55 + i * 0.12) % 1;
            const isHit = i / 8 < cfg.ratio;
            let x = 50;
            let y = 100;
            if (phase < 0.4) {
              const u = phase / 0.4;
              x = 50 + u * 50;
              y = 100 + (i % 3) * 6;
            } else if (isHit) {
              // bounce back from cache
              const u = (phase - 0.4) / 0.6;
              x = 160 - u * 80;
              y = 90 + Math.sin(u * Math.PI) * 10;
            } else {
              // miss to DB then back
              const u = (phase - 0.4) / 0.6;
              x = 160 + u * 170;
              y = 110;
            }
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r="3.2"
                fill={isHit ? "#6fbf9a" : "#e08a8a"}
                opacity={0.45 + phase * 0.55}
                filter={!isHit ? `url(#${uid}-glow)` : undefined}
              />
            );
          })}

          <text x="210" y="200" textAnchor="middle" fill="rgba(185,171,153,0.85)" fontSize="10" fontFamily="ui-monospace,monospace">
            live sample · hits {stats.hits} · misses {stats.misses}
          </text>
        </svg>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Cache memory" value={fmtBytes(memBytes)} tone="good" />
        <Stat label="Hit RPS" value={`~${hitRps.toFixed(0)}`} tone="good" />
        <Stat label="Miss → DB" value={`~${missRps.toFixed(0)} QPS`} tone={missRps > 30 ? "bad" : "warn"} />
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={hit}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          Memory ≈ entries × (key + value + metadata). DB QPS ≈ RPS × (1 − hit ratio). A bigger
          working set raises hits — but only if those keys are actually hot. Measure before you buy RAM.
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}

function fmtBytes(n: number) {
  const u = ["B", "KB", "MB", "GB"];
  let v = n;
  let i = 0;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i += 1;
  }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${u[i]}`;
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
