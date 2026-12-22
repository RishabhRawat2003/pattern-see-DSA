"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";
import { useDemoVisible } from "./visibility";

type Scene = "healthy" | "crash" | "failover" | "degraded";

const SCENES: { id: Scene; label: string }[] = [
  { id: "healthy", label: "Healthy" },
  { id: "crash", label: "Crash" },
  { id: "failover", label: "Failover" },
  { id: "degraded", label: "Degrade" },
];

export function FailoverDemo() {
  const reduce = useReducedMotion();
  const visible = useDemoVisible();
  const uid = useId().replace(/:/g, "");
  const [scene, setScene] = useState<Scene>("healthy");
  const [playing, setPlaying] = useState(!reduce);
  const [t, setT] = useState(0);

  useEffect(() => {
    if (!playing || reduce || !visible) return;
    const order: Scene[] = ["healthy", "crash", "failover", "degraded"];
    const idx = order.indexOf(scene);
    const hold = scene === "crash" ? 1600 : 2000;
    const id = window.setTimeout(() => setScene(order[(idx + 1) % order.length]), hold);
    return () => window.clearTimeout(id);
  }, [playing, reduce, visible, scene]);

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
  }, [playing, reduce, visible, scene]);

  const aUp = scene === "healthy" || scene === "degraded";
  const bUp = scene === "healthy" || scene === "failover" || scene === "degraded";
  const split = scene === "healthy";
  const recommendationsDown = scene === "degraded";

  return (
    <DemoShell
      title="Redundancy · health checks · failover"
      controls={
        <>
          {SCENES.map((s) => (
            <DemoBtn
              key={s.id}
              active={scene === s.id}
              onClick={() => {
                setScene(s.id);
                setPlaying(false);
              }}
            >
              {s.label}
            </DemoBtn>
          ))}
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_50%_0%,rgba(126,180,212,0.08),transparent_55%)]">
        <svg viewBox="0 0 420 230" className="h-[230px] w-full sm:h-[270px]" aria-hidden>
          <defs>
            <linearGradient id={`${uid}-ok`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(232,177,90,0.28)" />
              <stop offset="100%" stopColor="rgba(232,177,90,0.08)" />
            </linearGradient>
            <linearGradient id={`${uid}-dead`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(224,138,138,0.25)" />
              <stop offset="100%" stopColor="rgba(224,138,138,0.06)" />
            </linearGradient>
            <filter id={`${uid}-glow`}>
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <text x="210" y="24" textAnchor="middle" fill="rgba(185,171,153,0.9)" fontSize="11" fontFamily="ui-monospace,monospace">
            remove the single point of failure
          </text>

          {/* clients */}
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={36} cy={90 + i * 28} r="8" fill="rgba(126,180,212,0.2)" stroke="#7eb4d4" />
          ))}
          <text x="36" y="70" textAnchor="middle" fill="rgba(185,171,153,0.85)" fontSize="9" fontFamily="ui-monospace,monospace">
            users
          </text>

          {/* LB */}
          <rect x="90" y="100" width="70" height="36" rx="10" fill="rgba(126,180,212,0.12)" stroke="rgba(126,180,212,0.55)" />
          <text x="125" y="122" textAnchor="middle" fill="#7eb4d4" fontSize="10" fontFamily="ui-monospace,monospace">
            LB
          </text>

          {/* lines to apps */}
          <motion.line
            x1="160"
            y1="118"
            x2="220"
            y2="78"
            stroke={aUp && (split || scene === "degraded") ? "rgba(126,180,212,0.5)" : "rgba(244,236,225,0.08)"}
            strokeWidth="2"
            strokeDasharray={aUp ? "0" : "4 4"}
            animate={{ opacity: aUp && split ? 1 : aUp && scene === "degraded" ? 0.5 : 0.25 }}
          />
          <motion.line
            x1="160"
            y1="118"
            x2="220"
            y2="158"
            stroke={bUp ? "rgba(126,180,212,0.55)" : "rgba(244,236,225,0.08)"}
            strokeWidth="2"
            animate={{
              opacity: bUp ? 1 : 0.2,
              strokeWidth: scene === "failover" || scene === "crash" ? 2.5 : 2,
            }}
          />

          {/* App A */}
          <Instance
            x={220}
            y={48}
            label="app A"
            alive={aUp}
            uid={uid}
            health={aUp ? "healthy" : "failed"}
            shake={scene === "crash"}
          />

          {/* App B */}
          <Instance
            x={220}
            y={128}
            label="app B"
            alive={bUp}
            uid={uid}
            health={bUp ? (scene === "failover" ? "active" : "healthy") : "failed"}
            highlight={scene === "failover"}
          />

          {/* optional dependency */}
          <rect
            x={330}
            y={88}
            width={64}
            height={50}
            rx="12"
            fill={recommendationsDown ? "rgba(224,138,138,0.12)" : "rgba(111,191,154,0.1)"}
            stroke={recommendationsDown ? "rgba(224,138,138,0.55)" : "rgba(111,191,154,0.45)"}
          />
          <text x="362" y="110" textAnchor="middle" fill="#f4ece1" fontSize="10" fontFamily="ui-monospace,monospace">
            recs
          </text>
          <text
            x="362"
            y="126"
            textAnchor="middle"
            fill={recommendationsDown ? "#e08a8a" : "#6fbf9a"}
            fontSize="9"
            fontFamily="ui-monospace,monospace"
          >
            {recommendationsDown ? "down" : "ok"}
          </text>

          <line
            x1="292"
            y1="88"
            x2="330"
            y2="105"
            stroke={recommendationsDown ? "rgba(224,138,138,0.4)" : "rgba(111,191,154,0.35)"}
            strokeDasharray={recommendationsDown ? "4 3" : "0"}
          />

          {/* traffic dots */}
          {Array.from({ length: 8 }, (_, i) => {
            const phase = (t * 0.5 + i * 0.12) % 1;
            if (scene === "crash" && phase > 0.4) {
              // drops on the floor near A
              return (
                <circle
                  key={i}
                  cx={200 + Math.sin(t + i) * 8}
                  cy={70 + (i % 3) * 6}
                  r="3"
                  fill="#e08a8a"
                  opacity={0.7}
                />
              );
            }
            const toB = !split || i % 2 === 1;
            const targetY = toB ? 158 : 78;
            let x = 50;
            let y = 118;
            if (phase < 0.25) {
              x = 50 + (phase / 0.25) * 75;
              y = 118;
            } else if (phase < 0.55) {
              const u = (phase - 0.25) / 0.3;
              x = 125 + u * 95;
              y = 118 + (targetY - 118) * u;
            } else if (recommendationsDown && toB && phase > 0.7 && i % 3 === 0) {
              // core path still succeeds without recs
              x = 292 + ((phase - 0.7) / 0.3) * 20;
              y = targetY;
            } else {
              const u = (phase - 0.55) / 0.45;
              x = 220 + u * 70;
              y = targetY;
            }
            const color = phase > 0.7 ? "#6fbf9a" : "#7eb4d4";
            return <circle key={i} cx={x} cy={y} r="3.2" fill={color} opacity={0.45 + phase * 0.55} />;
          })}

          <AnimatePresence mode="wait">
            <motion.text
              key={scene}
              x="210"
              y="216"
              textAnchor="middle"
              fill={scene === "crash" ? "#e08a8a" : scene === "degraded" ? "#e8b15a" : "#6fbf9a"}
              fontSize="11"
              fontFamily="ui-monospace,monospace"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {scene === "healthy" && "both instances pass health checks · traffic splits"}
              {scene === "crash" && "app A dies · single instance would be a total outage"}
              {scene === "failover" && "LB fails health check · all traffic moves to app B"}
              {scene === "degraded" && "recs down · core API still serves (graceful degradation)"}
            </motion.text>
          </AnimatePresence>
        </svg>
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={scene}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          {scene === "healthy" &&
            "Redundancy starts with two healthy instances behind a load balancer — no single app box is a SPOF."}
          {scene === "crash" &&
            "When A crashes, a solo deployment would be offline. With two instances you still have a path — if the LB reacts."}
          {scene === "failover" &&
            "Health checks mark A unhealthy; failover shifts traffic to B. RTO is how long users feel the blip."}
          {scene === "degraded" &&
            "Optional dependency (recommendations) fails, but login and core reads stay up — degrade, don’t die."}
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}

function Instance({
  x,
  y,
  label,
  alive,
  uid,
  health,
  shake,
  highlight,
}: {
  x: number;
  y: number;
  label: string;
  alive: boolean;
  uid: string;
  health: string;
  shake?: boolean;
  highlight?: boolean;
}) {
  return (
    <motion.g
      animate={shake && !alive ? { x: [0, -3, 3, -2, 2, 0] } : { x: 0 }}
      transition={shake ? { duration: 0.45, repeat: Infinity, repeatDelay: 0.6 } : { duration: 0.2 }}
    >
      <motion.rect
        x={x}
        y={y}
        width="72"
        height="56"
        rx="12"
        fill={alive ? `url(#${uid}-ok)` : `url(#${uid}-dead)`}
        stroke={alive ? (highlight ? "rgba(111,191,154,0.7)" : "rgba(232,177,90,0.55)") : "rgba(224,138,138,0.65)"}
        strokeWidth={highlight ? 2 : 1.5}
        animate={{ opacity: alive ? 1 : 0.75 }}
        transition={spring}
      />
      <text x={x + 36} y={y + 24} textAnchor="middle" fill="#f4ece1" fontSize="12" fontFamily="Georgia,serif">
        {label}
      </text>
      <text
        x={x + 36}
        y={y + 42}
        textAnchor="middle"
        fill={alive ? "#6fbf9a" : "#e08a8a"}
        fontSize="9"
        fontFamily="ui-monospace,monospace"
      >
        {health}
      </text>
      {!alive ? (
        <text x={x + 36} y={y + 30} textAnchor="middle" fill="#e08a8a" fontSize="18" opacity="0.5">
          ✕
        </text>
      ) : null}
    </motion.g>
  );
}
