"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useMemo, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";
import { useDemoVisible } from "./visibility";

type Scale = "year1" | "year3" | "year5";

const SCALES: Record<Scale, { years: number; label: string }> = {
  year1: { years: 1, label: "1 yr" },
  year3: { years: 3, label: "3 yr" },
  year5: { years: 5, label: "5 yr" },
};

// Job portal defaults from roadmap flavor
const RECORDS_PER_DAY = 50_000;
const BYTES_PER_RECORD = 5 * 1024; // 5 KB
const INDEX_FACTOR = 1.4;
const REPLICAS = 2;
const AVG_RESPONSE_KB = 8;
const PEAK_RPS = 70;

export function StorageBandwidthDemo() {
  const reduce = useReducedMotion();
  const visible = useDemoVisible();
  const uid = useId().replace(/:/g, "");
  const [scale, setScale] = useState<Scale>("year1");
  const [playing, setPlaying] = useState(!reduce);
  const [t, setT] = useState(0);
  const years = SCALES[scale].years;

  const numbers = useMemo(() => {
    const rawPerDay = RECORDS_PER_DAY * BYTES_PER_RECORD;
    const rawTotal = rawPerDay * 365 * years;
    const withIndex = rawTotal * INDEX_FACTOR;
    const withReplicas = withIndex * REPLICAS;
    const bandwidthBps = PEAK_RPS * AVG_RESPONSE_KB * 1024;
    return { rawPerDay, rawTotal, withIndex, withReplicas, bandwidthBps };
  }, [years]);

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
  }, [playing, reduce, visible, scale]);

  const maxBar = numbers.withReplicas;
  const layers = [
    { key: "raw", label: "raw data", bytes: numbers.rawTotal, color: "#7eb4d4" },
    { key: "idx", label: "+ indexes", bytes: numbers.withIndex, color: "#e8b15a" },
    { key: "rep", label: `×${REPLICAS} replicas`, bytes: numbers.withReplicas, color: "#e08a8a" },
  ];

  return (
    <DemoShell
      title="Storage growth · bandwidth"
      controls={
        <>
          {(Object.keys(SCALES) as Scale[]).map((s) => (
            <DemoBtn key={s} active={scale === s} onClick={() => setScale(s)}>
              {SCALES[s].label}
            </DemoBtn>
          ))}
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_30%_0%,rgba(232,177,90,0.08),transparent_55%)]">
        <svg viewBox="0 0 420 220" className="h-[220px] w-full sm:h-[260px]" aria-hidden>
          <defs>
            <filter id={`${uid}-glow`}>
              <feGaussianBlur stdDeviation="2.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <text x="210" y="22" textAnchor="middle" fill="rgba(185,171,153,0.9)" fontSize="11" fontFamily="ui-monospace,monospace">
            {RECORDS_PER_DAY.toLocaleString("en-US")} records/day × 5 KB
          </text>

          {/* stacked growth jars */}
          {layers.map((layer, i) => {
            const h = Math.max(18, (layer.bytes / maxBar) * 120);
            const x = 50 + i * 110;
            const pulse = playing ? 1 + Math.sin(t * 2 + i) * 0.015 : 1;
            return (
              <g key={layer.key}>
                <rect x={x} y={40} width="70" height="130" rx="10" fill="rgba(244,236,225,0.04)" stroke="rgba(244,236,225,0.1)" />
                <motion.rect
                  x={x + 6}
                  width="58"
                  rx="8"
                  fill={layer.color}
                  opacity={0.35 + i * 0.15}
                  initial={false}
                  animate={{ y: Math.round((162 - h * pulse) * 100) / 100, height: Math.round(h * pulse * 100) / 100 }}
                  transition={spring}
                  filter={i === 2 ? `url(#${uid}-glow)` : undefined}
                />
                <text x={x + 35} y="185" textAnchor="middle" fill="rgba(185,171,153,0.85)" fontSize="9" fontFamily="ui-monospace,monospace">
                  {layer.label}
                </text>
                <text x={x + 35} y="200" textAnchor="middle" fill="#f4ece1" fontSize="10" fontFamily="ui-monospace,monospace">
                  {fmtBytes(layer.bytes)}
                </text>
              </g>
            );
          })}

          {/* pipe for bandwidth */}
          <text x="380" y="70" textAnchor="end" fill="rgba(185,171,153,0.85)" fontSize="9" fontFamily="ui-monospace,monospace">
            egress
          </text>
          {Array.from({ length: 5 }, (_, i) => {
            const phase = (t * 0.6 + i * 0.2) % 1;
            return (
              <circle
                key={i}
                cx={360}
                cy={90 + phase * 60}
                r="3"
                fill="#6fbf9a"
                opacity={0.4 + phase * 0.6}
              />
            );
          })}
          <text x="380" y="175" textAnchor="end" fill="#6fbf9a" fontSize="10" fontFamily="ui-monospace,monospace">
            {fmtBytes(numbers.bandwidthBps)}/s
          </text>
        </svg>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Raw / day" value={fmtBytes(numbers.rawPerDay)} tone="good" />
        <Stat label={`Disk @ ${years}y`} value={fmtBytes(numbers.withReplicas)} tone="warn" />
        <Stat label="Peak bandwidth" value={`${fmtBytes(numbers.bandwidthBps)}/s`} tone="good" />
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={scale}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          Raw growth is only the start. Indexes (~{Math.round((INDEX_FACTOR - 1) * 100)}%) and{" "}
          {REPLICAS}× replication multiply disk. Bandwidth ≈ {PEAK_RPS} RPS × {AVG_RESPONSE_KB} KB
          responses. Retention policy decides whether year 5 is archive or hot storage.
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}

function fmtBytes(n: number) {
  const u = ["B", "KB", "MB", "GB", "TB"];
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
