"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";
import { useDemoVisible } from "./visibility";

type Mode = "sticky" | "local" | "redis";

export function StatelessDemo() {
  const reduce = useReducedMotion();
  const visible = useDemoVisible();
  const uid = useId().replace(/:/g, "");
  const [mode, setMode] = useState<Mode>("local");
  const [playing, setPlaying] = useState(!reduce);
  const [t, setT] = useState(0);
  const [target, setTarget] = useState<0 | 1>(0);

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

  // flip which instance gets the next request
  useEffect(() => {
    if (!playing || reduce || !visible) return;
    const id = window.setInterval(() => {
      setTarget((x) => (mode === "sticky" ? 0 : ((x ^ 1) as 0 | 1)));
    }, 1400);
    return () => window.clearInterval(id);
  }, [playing, reduce, visible, mode]);

  const sessionOnA = true;
  const sessionOnB = mode === "redis";
  const requestOk =
    mode === "redis" || mode === "sticky" || (mode === "local" && target === 0);
  const lost = mode === "local" && target === 1;

  return (
    <DemoShell
      title="Sessions when you scale out"
      controls={
        <>
          <DemoBtn active={mode === "local"} onClick={() => setMode("local")}>
            In-memory
          </DemoBtn>
          <DemoBtn active={mode === "sticky"} onClick={() => setMode("sticky")}>
            Sticky
          </DemoBtn>
          <DemoBtn active={mode === "redis"} onClick={() => setMode("redis")}>
            Redis
          </DemoBtn>
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_40%_0%,rgba(232,177,90,0.08),transparent_55%)]">
        <svg viewBox="0 0 420 230" className="h-[230px] w-full sm:h-[270px]" aria-hidden>
          <defs>
            <linearGradient id={`${uid}-box`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(232,177,90,0.28)" />
              <stop offset="100%" stopColor="rgba(232,177,90,0.08)" />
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
            where does the session live?
          </text>

          {/* user */}
          <circle cx="40" cy="110" r="14" fill="rgba(126,180,212,0.2)" stroke="#7eb4d4" strokeWidth="1.5" />
          <text x="40" y="114" textAnchor="middle" fill="#f4ece1" fontSize="10" fontFamily="ui-monospace,monospace">
            you
          </text>

          {/* LB */}
          <rect x="90" y="92" width="70" height="36" rx="10" fill="rgba(126,180,212,0.12)" stroke="rgba(126,180,212,0.55)" />
          <text x="125" y="114" textAnchor="middle" fill="#7eb4d4" fontSize="10" fontFamily="ui-monospace,monospace">
            {mode === "sticky" ? "sticky LB" : "LB"}
          </text>

          {/* apps */}
          {[0, 1].map((i) => {
            const x = 200;
            const y = i === 0 ? 48 : 128;
            const hasSession = i === 0 ? sessionOnA : sessionOnB;
            const hit = target === i;
            return (
              <g key={i}>
                <motion.rect
                  x={x}
                  y={y}
                  width="88"
                  height="56"
                  rx="12"
                  fill={`url(#${uid}-box)`}
                  stroke={hit ? "rgba(232,177,90,0.85)" : "rgba(232,177,90,0.4)"}
                  strokeWidth={hit ? 2 : 1.4}
                  filter={hit ? `url(#${uid}-glow)` : undefined}
                  animate={{ scale: hit ? 1.02 : 1 }}
                  transition={spring}
                />
                <text x={x + 44} y={y + 24} textAnchor="middle" fill="#f4ece1" fontSize="12" fontFamily="Georgia,serif">
                  app {i === 0 ? "A" : "B"}
                </text>
                <text
                  x={x + 44}
                  y={y + 42}
                  textAnchor="middle"
                  fill={hasSession ? "#6fbf9a" : "rgba(185,171,153,0.7)"}
                  fontSize="9"
                  fontFamily="ui-monospace,monospace"
                >
                  {mode === "redis" ? "stateless" : hasSession ? "session●" : "no session"}
                </text>
              </g>
            );
          })}

          {/* Redis store */}
          <motion.rect
            x="320"
            y="88"
            width="72"
            height="50"
            rx="12"
            fill={mode === "redis" ? "rgba(111,191,154,0.14)" : "rgba(244,236,225,0.04)"}
            stroke={mode === "redis" ? "rgba(111,191,154,0.55)" : "rgba(244,236,225,0.12)"}
            animate={{ opacity: mode === "redis" ? 1 : 0.45 }}
          />
          <text
            x="356"
            y="110"
            textAnchor="middle"
            fill={mode === "redis" ? "#6fbf9a" : "rgba(185,171,153,0.55)"}
            fontSize="10"
            fontFamily="ui-monospace,monospace"
          >
            Redis
          </text>
          <text
            x="356"
            y="126"
            textAnchor="middle"
            fill={mode === "redis" ? "#f4ece1" : "rgba(185,171,153,0.45)"}
            fontSize="9"
            fontFamily="ui-monospace,monospace"
          >
            {mode === "redis" ? "session●" : "unused"}
          </text>

          {/* links to redis */}
          {mode === "redis" ? (
            <>
              <line x1="288" y1="76" x2="320" y2="100" stroke="rgba(111,191,154,0.4)" strokeWidth="1.5" />
              <line x1="288" y1="156" x2="320" y2="120" stroke="rgba(111,191,154,0.4)" strokeWidth="1.5" />
            </>
          ) : null}

          {/* flying request */}
          {Array.from({ length: 1 }, () => {
            const phase = (t * 0.35) % 1;
            const ty = target === 0 ? 76 : 156;
            let x = 40;
            let y = 110;
            if (phase < 0.3) {
              const u = phase / 0.3;
              x = 40 + u * 85;
              y = 110;
            } else if (phase < 0.65) {
              const u = (phase - 0.3) / 0.35;
              x = 125 + u * 75;
              y = 110 + (ty - 110) * u;
            } else {
              const u = (phase - 0.65) / 0.35;
              x = 200 + u * 40;
              y = ty;
            }
            return (
              <g key="req">
                <circle cx={x} cy={y} r="5" fill={lost ? "#e08a8a" : "#7eb4d4"} filter={`url(#${uid}-glow)`} />
                {phase > 0.75 ? (
                  <text
                    x={x + 18}
                    y={y + 4}
                    fill={lost ? "#e08a8a" : "#6fbf9a"}
                    fontSize="10"
                    fontFamily="ui-monospace,monospace"
                  >
                    {lost ? "401 lost" : "ok"}
                  </text>
                ) : null}
              </g>
            );
          })}

          <text
            x="210"
            y="214"
            textAnchor="middle"
            fill={lost ? "#e08a8a" : requestOk ? "#6fbf9a" : "rgba(185,171,153,0.8)"}
            fontSize="11"
            fontFamily="ui-monospace,monospace"
          >
            {mode === "local" && (lost ? "hit app B — session stuck on A" : "hit app A — session found")}
            {mode === "sticky" && "LB pins you to A — works until A dies"}
            {mode === "redis" && "any app loads the session from Redis"}
          </text>
        </svg>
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
          {mode === "local" &&
            "Session lives in app A’s memory. When the load balancer sends you to B, you’re logged out — classic sticky-state bug."}
          {mode === "sticky" &&
            "Sticky sessions keep you on A. Scaling and failover get harder; if A dies, those sessions die with it."}
          {mode === "redis" &&
            "Apps stay stateless. Session data sits in Redis (or JWTs). Any instance can serve you — this is how you scale Express horizontally."}
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}
