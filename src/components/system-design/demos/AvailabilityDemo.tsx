"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";
import { useDemoVisible } from "./visibility";

type Tier = "99" | "99.9" | "99.99";

const TIERS: Record<
  Tier,
  { label: string; uptime: number; downMinYear: number; downMinMonth: number; nines: string }
> = {
  "99": { label: "99%", uptime: 99, downMinYear: 5256, downMinMonth: 438, nines: "two nines" },
  "99.9": { label: "99.9%", uptime: 99.9, downMinYear: 526, downMinMonth: 43.8, nines: "three nines" },
  "99.99": { label: "99.99%", uptime: 99.99, downMinYear: 52.6, downMinMonth: 4.38, nines: "four nines" },
};

function fmtMinutes(m: number) {
  if (m >= 1440) return `${(m / 1440).toFixed(1)} days`;
  if (m >= 60) return `${(m / 60).toFixed(1)} hours`;
  return `${m < 10 ? m.toFixed(1) : Math.round(m)} min`;
}

export function AvailabilityDemo() {
  const reduce = useReducedMotion();
  const visible = useDemoVisible();
  const uid = useId().replace(/:/g, "");
  const [tier, setTier] = useState<Tier>("99.9");
  const [playing, setPlaying] = useState(!reduce);
  const [t, setT] = useState(0);
  const cfg = TIERS[tier];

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
  }, [playing, reduce, visible, tier]);

  // year timeline: 360px wide, downtime segment proportional (min visual 4px)
  const yearW = 340;
  const downFrac = (100 - cfg.uptime) / 100;
  const downW = Math.max(4, yearW * downFrac * (tier === "99" ? 1 : tier === "99.9" ? 8 : 40));
  const upW = yearW - downW;

  // heartbeat: occasional blip when "down"
  const cycle = t % 8;
  const inOutage = cycle > 6.2 && cycle < 7.1;
  const sliOk = !inOutage || tier === "99";

  return (
    <DemoShell
      title="Uptime budgets · SLI / SLO"
      controls={
        <>
          {(Object.keys(TIERS) as Tier[]).map((k) => (
            <DemoBtn key={k} active={tier === k} onClick={() => setTier(k)}>
              {TIERS[k].label}
            </DemoBtn>
          ))}
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_30%_0%,rgba(111,191,154,0.08),transparent_55%)]">
        <svg viewBox="0 0 420 210" className="h-[210px] w-full sm:h-[240px]" aria-hidden>
          <defs>
            <linearGradient id={`${uid}-up`} x1="0" x2="1">
              <stop offset="0%" stopColor="rgba(111,191,154,0.55)" />
              <stop offset="100%" stopColor="rgba(111,191,154,0.25)" />
            </linearGradient>
            <filter id={`${uid}-glow`}>
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <text x="40" y="28" fill="rgba(185,171,153,0.9)" fontSize="11" fontFamily="ui-monospace,monospace">
            year timeline · downtime budget
          </text>

          {/* year bar */}
          <rect x="40" y="48" width={yearW} height="28" rx="8" fill="rgba(244,236,225,0.06)" />
          <motion.rect
            x="40"
            y="48"
            height="28"
            rx="8"
            fill={`url(#${uid}-up)`}
            initial={false}
            animate={{ width: upW }}
            transition={spring}
          />
          <motion.rect
            y="48"
            height="28"
            rx="6"
            fill="#e08a8a"
            initial={false}
            animate={{ x: 40 + upW, width: downW }}
            transition={spring}
            filter={`url(#${uid}-glow)`}
          />
          <text x="40" y="94" fill="#6fbf9a" fontSize="10" fontFamily="ui-monospace,monospace">
            uptime
          </text>
          <text x={40 + yearW} y="94" textAnchor="end" fill="#e08a8a" fontSize="10" fontFamily="ui-monospace,monospace">
            downtime {fmtMinutes(cfg.downMinYear)}/yr
          </text>

          {/* service pulse */}
          <text x="40" y="122" fill="rgba(185,171,153,0.9)" fontSize="11" fontFamily="ui-monospace,monospace">
            live SLI · request success
          </text>
          <rect x="40" y="134" width="64" height="48" rx="12" fill="rgba(232,177,90,0.1)" stroke="rgba(232,177,90,0.45)" />
          <text x="72" y="162" textAnchor="middle" fill="#f4ece1" fontSize="12" fontFamily="Georgia,serif">
            API
          </text>

          {/* requests */}
          {Array.from({ length: 7 }, (_, i) => {
            const phase = (t * 0.45 + i * 0.14) % 1;
            const x = 120 + phase * 200;
            const failed = inOutage && phase > 0.35 && phase < 0.7;
            return (
              <circle
                key={i}
                cx={x}
                cy={158}
                r="4"
                fill={failed ? "#e08a8a" : "#7eb4d4"}
                opacity={0.4 + phase * 0.6}
              />
            );
          })}

          <motion.rect
            x="330"
            y="134"
            width="50"
            height="48"
            rx="12"
            animate={{
              fill: sliOk ? "rgba(111,191,154,0.15)" : "rgba(224,138,138,0.18)",
              stroke: sliOk ? "rgba(111,191,154,0.55)" : "rgba(224,138,138,0.7)",
            }}
            strokeWidth="1.5"
          />
          <text x="355" y="156" textAnchor="middle" fill="#f4ece1" fontSize="11" fontFamily="ui-monospace,monospace">
            SLI
          </text>
          <text
            x="355"
            y="172"
            textAnchor="middle"
            fill={sliOk ? "#6fbf9a" : "#e08a8a"}
            fontSize="10"
            fontFamily="ui-monospace,monospace"
          >
            {sliOk ? "ok" : "error"}
          </text>
        </svg>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="SLO target" value={cfg.label} tone="good" />
        <Stat label="Budget / month" value={fmtMinutes(cfg.downMinMonth)} tone={tier === "99" ? "warn" : "good"} />
        <Stat label="Common name" value={cfg.nines} tone="warn" />
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={tier}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          {tier === "99" &&
            "Two nines still allow days of downtime per year. Fine for internal tools; painful for a paid product."}
          {tier === "99.9" &&
            "Three nines ≈ 43 minutes/month. One long outage burns the whole budget — this is a common public API SLO."}
          {tier === "99.99" &&
            "Four nines leaves only minutes per month. You need redundancy, fast failover, and careful deploys — not heroics."}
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
