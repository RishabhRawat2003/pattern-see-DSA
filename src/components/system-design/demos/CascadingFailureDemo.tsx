"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";
import { useDemoVisible } from "./visibility";

type Mode = "storm" | "timeout" | "bulkhead";

export function CascadingFailureDemo() {
  const reduce = useReducedMotion();
  const visible = useDemoVisible();
  const uid = useId().replace(/:/g, "");
  const [mode, setMode] = useState<Mode>("storm");
  const [playing, setPlaying] = useState(!reduce);
  const [t, setT] = useState(0);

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
  }, [playing, reduce, visible, mode]);

  const apiMelting = mode === "storm";
  const otherOk = mode !== "storm";
  const threadsUsed = mode === "storm" ? 96 : mode === "timeout" ? 40 : 28;
  const depLoad = mode === "storm" ? 98 : mode === "timeout" ? 55 : 48;

  return (
    <DemoShell
      title="Cascading failures · timeouts · bulkheads"
      controls={
        <>
          <DemoBtn active={mode === "storm"} onClick={() => setMode("storm")}>
            Retry storm
          </DemoBtn>
          <DemoBtn active={mode === "timeout"} onClick={() => setMode("timeout")}>
            + Timeouts
          </DemoBtn>
          <DemoBtn active={mode === "bulkhead"} onClick={() => setMode("bulkhead")}>
            + Bulkhead
          </DemoBtn>
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_70%_40%,rgba(224,138,138,0.09),transparent_50%)]">
        <svg viewBox="0 0 420 230" className="h-[230px] w-full sm:h-[270px]" aria-hidden>
          <defs>
            <linearGradient id={`${uid}-api`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(232,177,90,0.28)" />
              <stop offset="100%" stopColor="rgba(232,177,90,0.08)" />
            </linearGradient>
            <linearGradient id={`${uid}-hot`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(224,138,138,0.35)" />
              <stop offset="100%" stopColor="rgba(224,138,138,0.08)" />
            </linearGradient>
            <filter id={`${uid}-glow`}>
              <feGaussianBlur stdDeviation="3.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <text x="210" y="22" textAnchor="middle" fill="rgba(185,171,153,0.9)" fontSize="11" fontFamily="ui-monospace,monospace">
            one slow dependency can sink the ship
          </text>

          {/* clients */}
          <text x="40" y="48" fill="rgba(185,171,153,0.85)" fontSize="9" fontFamily="ui-monospace,monospace">
            clients
          </text>
          {[0, 1, 2, 3].map((i) => (
            <circle key={i} cx={32 + (i % 2) * 16} cy={70 + Math.floor(i / 2) * 20} r="6" fill="rgba(126,180,212,0.25)" stroke="#7eb4d4" />
          ))}

          {/* API box */}
          <motion.rect
            x="100"
            y="58"
            width="100"
            height="90"
            rx="14"
            fill={apiMelting ? `url(#${uid}-hot)` : `url(#${uid}-api)`}
            stroke={apiMelting ? "rgba(224,138,138,0.75)" : "rgba(232,177,90,0.55)"}
            strokeWidth="1.75"
            filter={apiMelting ? `url(#${uid}-glow)` : undefined}
            animate={apiMelting ? { x: [100, 98, 102, 100] } : { x: 100 }}
            transition={apiMelting ? { duration: 0.4, repeat: Infinity } : spring}
          />
          <text x="150" y="88" textAnchor="middle" fill="#f4ece1" fontSize="13" fontFamily="Georgia,serif">
            API
          </text>
          <text x="150" y="108" textAnchor="middle" fill={apiMelting ? "#e08a8a" : "#e8b15a"} fontSize="9" fontFamily="ui-monospace,monospace">
            threads {threadsUsed}%
          </text>
          <text x="150" y="124" textAnchor="middle" fill="rgba(185,171,153,0.85)" fontSize="8" fontFamily="ui-monospace,monospace">
            {mode === "storm" ? "waiting forever" : mode === "timeout" ? "fail fast" : "isolated pool"}
          </text>

          {/* thread bar */}
          <rect x="112" y="132" width="76" height="6" rx="3" fill="rgba(244,236,225,0.1)" />
          <motion.rect
            x="112"
            y="132"
            height="6"
            rx="3"
            fill={apiMelting ? "#e08a8a" : "#6fbf9a"}
            initial={false}
            animate={{ width: (threadsUsed / 100) * 76 }}
            transition={spring}
          />

          {/* dependency */}
          <motion.rect
            x="280"
            y="70"
            width="100"
            height="70"
            rx="14"
            fill={`url(#${uid}-hot)`}
            stroke="rgba(224,138,138,0.7)"
            filter={`url(#${uid}-glow)`}
          />
          <text x="330" y="100" textAnchor="middle" fill="#f4ece1" fontSize="12" fontFamily="Georgia,serif">
            payments
          </text>
          <text x="330" y="118" textAnchor="middle" fill="#e08a8a" fontSize="9" fontFamily="ui-monospace,monospace">
            slow · load {depLoad}%
          </text>

          {/* other endpoint - bulkhead demo */}
          <motion.rect
            x="100"
            y="168"
            width="100"
            height="40"
            rx="10"
            fill={otherOk ? "rgba(111,191,154,0.12)" : "rgba(224,138,138,0.12)"}
            stroke={otherOk ? "rgba(111,191,154,0.5)" : "rgba(224,138,138,0.5)"}
            animate={{ opacity: 1 }}
          />
          <text x="150" y="192" textAnchor="middle" fill={otherOk ? "#6fbf9a" : "#e08a8a"} fontSize="10" fontFamily="ui-monospace,monospace">
            /health · {otherOk ? "OK" : "down"}
          </text>

          {/* connection / retries */}
          {mode === "storm"
            ? Array.from({ length: 14 }, (_, i) => {
                const phase = (t * 0.9 + i * 0.07) % 1;
                const x = 200 + phase * 80;
                const y = 100 + Math.sin(phase * Math.PI * 4 + i) * 18;
                return <circle key={i} cx={x} cy={y} r="2.8" fill="#e08a8a" opacity={0.5 + phase * 0.5} />;
              })
            : Array.from({ length: mode === "bulkhead" ? 4 : 6 }, (_, i) => {
                const phase = (t * 0.35 + i * 0.16) % 1;
                // timeout: packet goes out then returns as error quickly
                const x = phase < 0.5 ? 200 + phase * 160 : 280 - (phase - 0.5) * 160;
                const y = 105 + (i % 2) * 8;
                const returning = phase >= 0.5;
                return (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r="3"
                    fill={returning ? "#e8b15a" : "#7eb4d4"}
                    opacity={0.55 + phase * 0.4}
                  />
                );
              })}

          {/* bulkhead wall */}
          {mode === "bulkhead" ? (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <line x1="100" y1="156" x2="200" y2="156" stroke="#6fbf9a" strokeWidth="2" strokeDasharray="5 3" />
              <text x="210" y="160" fill="#6fbf9a" fontSize="9" fontFamily="ui-monospace,monospace">
                bulkhead
              </text>
            </motion.g>
          ) : null}

          {/* retry labels */}
          {mode === "storm" ? (
            <motion.text
              x="250"
              y="55"
              fill="#e08a8a"
              fontSize="10"
              fontFamily="ui-monospace,monospace"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            >
              retries × retries × retries
            </motion.text>
          ) : null}

          {mode === "timeout" ? (
            <text x="250" y="55" fill="#e8b15a" fontSize="10" fontFamily="ui-monospace,monospace">
              timeout → error → backoff
            </text>
          ) : null}

          {mode === "bulkhead" ? (
            <text x="250" y="55" fill="#6fbf9a" fontSize="10" fontFamily="ui-monospace,monospace">
              limited pool for payments only
            </text>
          ) : null}
        </svg>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="API threads" value={`${threadsUsed}%`} tone={apiMelting ? "bad" : "good"} />
        <Stat label="Payments load" value={`${depLoad}%`} tone={depLoad > 80 ? "bad" : "warn"} />
        <Stat label="Other routes" value={otherOk ? "healthy" : "failing"} tone={otherOk ? "good" : "bad"} />
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={mode}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          {mode === "storm" &&
            "Payments is slow. The API retries without a timeout, threads pile up waiting, and even /health starts failing — cascade."}
          {mode === "timeout" &&
            "Fail fast with a timeout and backoff. Threads free up; the dependency still hurts payment calls, but the blast radius shrinks."}
          {mode === "bulkhead" &&
            "Isolate a small thread/connection pool for payments. The rest of the API stays healthy even while payments struggle."}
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
        initial={{ opacity: 0.4, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mt-1 font-mono text-sm ${color}`}
      >
        {value}
      </motion.p>
    </div>
  );
}
