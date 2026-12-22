"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";
import { useDemoVisible } from "./visibility";

export function BottleneckDemo() {
  const reduce = useReducedMotion();
  const visible = useDemoVisible();
  const uid = useId().replace(/:/g, "");
  const [apps, setApps] = useState(1);
  const [playing, setPlaying] = useState(!reduce);
  const [t, setT] = useState(0);

  const dbQueue = Math.max(0, (apps - 1) * 3 + (apps >= 3 ? 5 : 0));
  const appCpu = Math.max(22, 88 - apps * 20);
  const dbWait = 35 + apps * 60;
  const p95 = 85 + apps * 75 + dbQueue * 6;
  const bottleneck = apps >= 2;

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
  }, [playing, reduce, visible, apps]);

  const packetCount = 10 + apps * 3;

  return (
    <DemoShell
      title="Find the bottleneck"
      controls={
        <>
          <DemoBtn onClick={() => setApps((a) => Math.max(1, a - 1))}>− app</DemoBtn>
          <DemoBtn primary onClick={() => setApps((a) => Math.min(4, a + 1))}>
            + app server
          </DemoBtn>
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_80%_40%,rgba(224,138,138,0.08),transparent_50%)]">
        <svg viewBox="0 0 440 220" className="h-[230px] w-full sm:h-[270px]" aria-hidden>
          <defs>
            <filter id={`${uid}-hot`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id={`${uid}-app`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(232,177,90,0.25)" />
              <stop offset="100%" stopColor="rgba(232,177,90,0.07)" />
            </linearGradient>
            <linearGradient id={`${uid}-db`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(224,138,138,0.28)" />
              <stop offset="100%" stopColor="rgba(224,138,138,0.08)" />
            </linearGradient>
          </defs>

          <text x="48" y="28" textAnchor="middle" fill="rgba(185,171,153,0.9)" fontSize="11" fontFamily="ui-monospace,monospace">
            clients
          </text>
          <text x="200" y="28" textAnchor="middle" fill="rgba(232,177,90,0.95)" fontSize="11" fontFamily="ui-monospace,monospace">
            app tier ×{apps}
          </text>
          <text
            x="360"
            y="28"
            textAnchor="middle"
            fill={bottleneck ? "#e08a8a" : "rgba(185,171,153,0.9)"}
            fontSize="11"
            fontFamily="ui-monospace,monospace"
          >
            database
          </text>

          {/* clients cluster */}
          {[0, 1, 2, 3].map((i) => (
            <circle
              key={i}
              cx={36 + (i % 2) * 18}
              cy={88 + Math.floor(i / 2) * 22}
              r="7"
              fill="rgba(126,180,212,0.2)"
              stroke="#7eb4d4"
              strokeWidth="1.2"
            />
          ))}

          {/* app boxes */}
          {Array.from({ length: apps }, (_, i) => {
            const spread = apps === 1 ? 0 : (i - (apps - 1) / 2) * 56;
            const x = 200 + spread;
            return (
              <g key={i}>
                <motion.rect
                  x={x - 28}
                  y={70}
                  width="56"
                  height="70"
                  rx="12"
                  fill={`url(#${uid}-app)`}
                  stroke="rgba(232,177,90,0.5)"
                  initial={reduce ? false : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={spring}
                />
                <text x={x} y={100} textAnchor="middle" fill="#f4ece1" fontSize="12" fontFamily="Georgia,serif">
                  app
                </text>
                <text x={x} y={118} textAnchor="middle" fill="rgba(232,177,90,0.95)" fontSize="9" fontFamily="ui-monospace,monospace">
                  {appCpu}%
                </text>
              </g>
            );
          })}

          {/* DB */}
          <motion.rect
            x="318"
            y="68"
            width="84"
            height="74"
            rx="14"
            fill={`url(#${uid}-db)`}
            stroke={bottleneck ? "rgba(224,138,138,0.8)" : "rgba(224,138,138,0.4)"}
            strokeWidth={bottleneck ? 2 : 1.25}
            filter={bottleneck ? `url(#${uid}-hot)` : undefined}
            animate={{
              strokeWidth: bottleneck ? [1.5, 2.4, 1.5] : 1.25,
            }}
            transition={{ duration: 1.4, repeat: Infinity }}
          />
          <text x="360" y="100" textAnchor="middle" fill="#f4ece1" fontSize="13" fontFamily="Georgia,serif">
            DB
          </text>
          <text x="360" y="118" textAnchor="middle" fill="#e08a8a" fontSize="10" fontFamily="ui-monospace,monospace">
            wait {dbWait}ms
          </text>

          {/* funnel / neck visual */}
          <path
            d="M 260 90 L 318 95 L 318 115 L 260 120 Z"
            fill={bottleneck ? "rgba(224,138,138,0.12)" : "rgba(244,236,225,0.04)"}
            stroke={bottleneck ? "rgba(224,138,138,0.35)" : "rgba(244,236,225,0.1)"}
          />

          {/* queue pile before DB */}
          {Array.from({ length: Math.min(dbQueue, 12) }, (_, i) => {
            const col = i % 3;
            const row = Math.floor(i / 3);
            return (
              <motion.rect
                key={i}
                x={292 + col * 7}
                y={148 - row * 8}
                width="5"
                height="5"
                rx="1"
                fill="#e08a8a"
                initial={{ opacity: 0, y: 140 - row * 8 }}
                animate={{ opacity: 0.7 + (i % 3) * 0.1, y: 148 - row * 8 }}
                transition={{ delay: i * 0.03 }}
              />
            );
          })}

          {/* flowing packets */}
          {Array.from({ length: packetCount }, (_, i) => {
            const phase = (t * (bottleneck ? 0.28 : 0.55) + i * 0.09) % 1;
            // path: clients -> apps -> queue -> db
            let x = 60;
            let y = 100;
            if (phase < 0.35) {
              const u = phase / 0.35;
              x = 60 + u * 110;
              y = 100 + Math.sin(u * Math.PI) * 6 + (i % 3) * 4;
            } else if (phase < 0.55) {
              const u = (phase - 0.35) / 0.2;
              const target = 200 + ((i % apps) - (apps - 1) / 2) * Math.min(56, 56);
              x = 170 + (target - 170) * u;
              y = 100 + (i % 3) * 5;
            } else if (phase < 0.75) {
              // squeeze into neck / queue
              const u = (phase - 0.55) / 0.2;
              const slow = bottleneck ? u * u : u;
              x = 240 + slow * 70;
              y = 105 + (i % 4) * 3;
            } else {
              const u = (phase - 0.75) / 0.25;
              x = 310 + u * 50;
              y = 105;
            }
            const inQueue = bottleneck && phase > 0.55 && phase < 0.82;
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={inQueue ? 2.4 : 3.2}
                fill={inQueue ? "#e08a8a" : phase > 0.75 ? "#6fbf9a" : "#7eb4d4"}
                opacity={0.35 + phase * 0.65}
              />
            );
          })}

          {bottleneck ? (
            <text x="220" y="200" textAnchor="middle" fill="#e08a8a" fontSize="11" fontFamily="ui-monospace,monospace">
              bottleneck · DB queue depth {dbQueue}
            </text>
          ) : (
            <text x="220" y="200" textAnchor="middle" fill="rgba(185,171,153,0.85)" fontSize="11" fontFamily="ui-monospace,monospace">
              pipeline balanced — try adding app servers
            </text>
          )}
        </svg>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="App CPU" value={`${appCpu}%`} tone={appCpu > 70 ? "warn" : "good"} />
        <Stat label="DB wait" value={`${dbWait} ms`} tone={bottleneck ? "bad" : "warn"} />
        <Stat label="p95 latency" value={`${p95} ms`} tone={p95 > 250 ? "bad" : "warn"} />
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={apps}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          {apps === 1 &&
            "Packets flow clients → app → DB. App CPU is busy; the narrow DB neck is not overloaded yet."}
          {apps === 2 &&
            "Extra apps free CPU, but every request still funnels into one DB — the neck glows and a queue appears."}
          {apps >= 3 &&
            "More apps only feed the bottleneck. App CPU looks healthy while DB wait and p95 explode — scale or shard the constrained layer."}
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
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
        initial={{ opacity: 0.45, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mt-1 font-mono text-sm ${color}`}
      >
        {value}
      </motion.p>
    </div>
  );
}
