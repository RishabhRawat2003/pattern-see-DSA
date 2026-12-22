"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";
import { useDemoVisible } from "./visibility";

type Mode = "vertical" | "horizontal";

const V_COPY = [
  "One machine handles every request — start small.",
  "Scale up: bolt more CPU and RAM onto the same box.",
  "Buy the next size up again — still one machine.",
  "Hard ceiling: you can’t grow forever, and one crash takes everything down.",
];

const H_COPY = [
  "One app instance behind a balancer.",
  "Clone a second identical instance — traffic splits.",
  "Add more clones as load grows.",
  "Works when apps are stateless; local session files break this.",
];

const V_STEPS = [
  { cores: 1, cpu: 38, ram: 28, label: "1× CPU · 8 GB", w: 92, h: 78 },
  { cores: 2, cpu: 52, ram: 48, label: "2× CPU · 16 GB", w: 108, h: 100 },
  { cores: 4, cpu: 72, ram: 78, label: "4× CPU · 64 GB", w: 128, h: 128 },
  { cores: 4, cpu: 96, ram: 94, label: "MAX · no bigger SKU", w: 128, h: 128 },
] as const;

export function ScalingDemo() {
  const reduce = useReducedMotion();
  const visible = useDemoVisible();
  const uid = useId().replace(/:/g, "");
  const [mode, setMode] = useState<Mode>("vertical");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(!reduce);
  const [t, setT] = useState(0);

  useEffect(() => {
    if (!playing || reduce || !visible) return;
    const hold = mode === "vertical" ? (step === 3 ? 2800 : 1800) : step === 3 ? 2400 : 1500;
    const id = window.setTimeout(() => setStep((s) => (s >= 3 ? 0 : s + 1)), hold);
    return () => window.clearTimeout(id);
  }, [playing, reduce, visible, step, mode]);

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
  }, [playing, reduce, visible, mode, step]);

  const hCount = [1, 2, 3, 3][step];
  const packets = Array.from({ length: mode === "vertical" ? 8 + step * 3 : 6 + hCount }, (_, i) => i);
  const v = V_STEPS[step];
  const ceiling = mode === "vertical" && step >= 3;
  const cx = 200;
  const baseY = 188;

  return (
    <DemoShell
      title="Vertical vs horizontal scaling"
      controls={
        <>
          {(["vertical", "horizontal"] as Mode[]).map((m) => (
            <DemoBtn
              key={m}
              active={mode === m}
              onClick={() => {
                setMode(m);
                setStep(0);
                setPlaying(true);
              }}
            >
              {m}
            </DemoBtn>
          ))}
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_50%_0%,rgba(126,180,212,0.07),transparent_55%)]">
        <svg viewBox="0 0 420 240" className="h-[240px] w-full sm:h-[280px]" aria-hidden>
          <defs>
            <filter id={`${uid}-glow`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id={`${uid}-box`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(232,177,90,0.32)" />
              <stop offset="100%" stopColor="rgba(232,177,90,0.07)" />
            </linearGradient>
            <linearGradient id={`${uid}-hot`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(224,138,138,0.35)" />
              <stop offset="100%" stopColor="rgba(224,138,138,0.08)" />
            </linearGradient>
          </defs>

          {mode === "vertical" ? (
            <>
              <text
                x="210"
                y="22"
                textAnchor="middle"
                fill="rgba(185,171,153,0.9)"
                fontSize="11"
                fontFamily="ui-monospace,monospace"
              >
                scale up · same machine, bigger hardware
              </text>

              {/* hardware ceiling guide */}
              <motion.line
                x1="110"
                x2="310"
                y1="52"
                y2="52"
                stroke={ceiling ? "rgba(224,138,138,0.7)" : "rgba(244,236,225,0.12)"}
                strokeWidth="1.25"
                strokeDasharray="5 4"
                animate={{ opacity: step >= 2 ? 1 : 0.35 }}
              />
              <text
                x="318"
                y="56"
                fill={ceiling ? "#e08a8a" : "rgba(185,171,153,0.55)"}
                fontSize="9"
                fontFamily="ui-monospace,monospace"
              >
                max SKU
              </text>

              {/* backlog pile when congested */}
              {ceiling
                ? Array.from({ length: 10 }, (_, i) => {
                    const col = i % 4;
                    const row = Math.floor(i / 4);
                    const bob = Math.sin(t * 3 + i) * 1.5;
                    return (
                      <circle
                        key={`q-${i}`}
                        cx={78 + col * 10}
                        cy={baseY - 40 - row * 10 + bob}
                        r="3.5"
                        fill="#e08a8a"
                        opacity={0.55 + (i % 3) * 0.12}
                      />
                    );
                  })
                : null}

              {/* request path into machine */}
              {packets.map((i) => {
                const speed = ceiling ? 0.22 : 0.55 + step * 0.05;
                const phase = (t * speed + i * 0.11) % 1;
                if (ceiling && phase > 0.55) {
                  // stuck bouncing in backlog zone
                  const bx = 70 + (i % 5) * 12 + Math.sin(t * 2 + i) * 3;
                  const by = baseY - 30 - (i % 4) * 9 + Math.cos(t * 2.4 + i) * 2;
                  return <circle key={i} cx={bx} cy={by} r="3.2" fill="#e08a8a" opacity={0.75} />;
                }
                const enter = phase < 0.45;
                const inside = phase >= 0.45 && phase < 0.62;
                const exit = phase >= 0.62;
                let x = 40;
                let y = 100;
                if (enter) {
                  const u = phase / 0.45;
                  x = 40 + u * (cx - 40 - 10);
                  y = 110 + Math.sin(u * Math.PI) * 8 + (i % 3) * 6;
                } else if (inside) {
                  x = cx + Math.sin(t * 4 + i) * 6;
                  y = baseY - v.h / 2 + (i % 3) * 8 - 8;
                } else {
                  const u = (phase - 0.62) / 0.38;
                  x = cx + 20 + u * 120;
                  y = 110 + (i % 3) * 6;
                }
                return (
                  <circle
                    key={i}
                    cx={x}
                    cy={y}
                    r={inside ? 2.6 : 3.3}
                    fill={exit ? "#6fbf9a" : "#7eb4d4"}
                    opacity={0.4 + phase * 0.6}
                  />
                );
              })}

              {/* ghost next size (unreachable at ceiling) */}
              {ceiling ? (
                <rect
                  x={cx - 72}
                  y={baseY - 148}
                  width="144"
                  height="148"
                  rx="16"
                  fill="none"
                  stroke="rgba(224,138,138,0.35)"
                  strokeWidth="1.5"
                  strokeDasharray="6 5"
                />
              ) : null}

              {/* growing tower */}
              <motion.g
                animate={
                  ceiling
                    ? { x: [0, -2, 2, -1, 1, 0] }
                    : { x: 0 }
                }
                transition={
                  ceiling
                    ? { duration: 0.55, repeat: Infinity, repeatDelay: 0.8 }
                    : { duration: 0.2 }
                }
              >
                <motion.rect
                  initial={false}
                  animate={{
                    x: cx - v.w / 2,
                    y: baseY - v.h,
                    width: v.w,
                    height: v.h,
                  }}
                  transition={spring}
                  rx="14"
                  fill={ceiling ? `url(#${uid}-hot)` : `url(#${uid}-box)`}
                  stroke={ceiling ? "rgba(224,138,138,0.85)" : "rgba(232,177,90,0.6)"}
                  strokeWidth="1.75"
                  filter={ceiling ? `url(#${uid}-glow)` : undefined}
                />

                {/* rack shelf lines inside tower */}
                {Array.from({ length: Math.max(2, Math.floor(v.h / 22)) }, (_, i) => {
                  const yy = baseY - 16 - i * 20;
                  if (yy < baseY - v.h + 10) return null;
                  return (
                    <motion.line
                      key={i}
                      initial={false}
                      animate={{
                        x1: cx - v.w / 2 + 10,
                        x2: cx + v.w / 2 - 10,
                        y1: yy,
                        y2: yy,
                      }}
                      transition={spring}
                      stroke="rgba(244,236,225,0.09)"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* CPU cores lighting up as you scale */}
                {Array.from({ length: 4 }, (_, i) => {
                  const on = i < v.cores;
                  const cols = 2;
                  const coreSize = 13;
                  const gap = 7;
                  const gridW = cols * coreSize + gap;
                  const startX = cx - gridW / 2;
                  const col = i % cols;
                  const row = Math.floor(i / cols);
                  const x = startX + col * (coreSize + gap);
                  const y = baseY - v.h + 18 + row * (coreSize + gap);
                  const busy = on && (ceiling || i < Math.ceil((v.cpu / 100) * v.cores));
                  return (
                    <motion.rect
                      key={i}
                      animate={{
                        x,
                        y,
                        opacity: on ? 1 : 0.18,
                      }}
                      transition={spring}
                      width={coreSize}
                      height={coreSize}
                      rx="3"
                      fill={
                        !on
                          ? "rgba(244,236,225,0.08)"
                          : ceiling
                            ? "#e08a8a"
                            : busy
                              ? "#e8b15a"
                              : "rgba(232,177,90,0.35)"
                      }
                    />
                  );
                })}

                {/* pulsing activity when processing */}
                {!ceiling ? (
                  <motion.circle
                    cx={cx}
                    initial={false}
                    animate={{ cy: baseY - v.h / 2, opacity: [0.15, 0.4, 0.15] }}
                    transition={{ duration: 1.2, repeat: Infinity }}
                    r={Math.min(v.w, v.h) / 3}
                    fill="rgba(232,177,90,0.2)"
                  />
                ) : null}

                <motion.text
                  animate={{ y: baseY - 12 }}
                  transition={spring}
                  x={cx}
                  textAnchor="middle"
                  fill="#f4ece1"
                  fontSize="11"
                  fontFamily="ui-monospace,monospace"
                >
                  {v.label}
                </motion.text>
              </motion.g>

              {/* upgrade flash badges */}
              <AnimatePresence>
                {step > 0 && step < 3 ? (
                  <motion.g
                    key={`up-${step}`}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={snappy}
                  >
                    <rect
                      x="292"
                      y="78"
                      width="92"
                      height="44"
                      rx="10"
                      fill="rgba(111,191,154,0.12)"
                      stroke="rgba(111,191,154,0.45)"
                    />
                    <text x="338" y="96" textAnchor="middle" fill="#6fbf9a" fontSize="10" fontFamily="ui-monospace,monospace">
                      UPGRADE
                    </text>
                    <text x="338" y="112" textAnchor="middle" fill="#f4ece1" fontSize="10" fontFamily="ui-monospace,monospace">
                      +CPU +RAM
                    </text>
                  </motion.g>
                ) : null}
                {ceiling ? (
                  <motion.g
                    key="ceil"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <rect
                      x="292"
                      y="78"
                      width="92"
                      height="44"
                      rx="10"
                      fill="rgba(224,138,138,0.12)"
                      stroke="rgba(224,138,138,0.55)"
                    />
                    <text x="338" y="96" textAnchor="middle" fill="#e08a8a" fontSize="10" fontFamily="ui-monospace,monospace">
                      CEILING
                    </text>
                    <text x="338" y="112" textAnchor="middle" fill="#f4ece1" fontSize="10" fontFamily="ui-monospace,monospace">
                      1 failure domain
                    </text>
                  </motion.g>
                ) : null}
              </AnimatePresence>

              {/* dual meters */}
              <ResourceMeter x={28} y={58} label="CPU" pct={v.cpu} hot={ceiling} />
              <ResourceMeter x={58} y={58} label="RAM" pct={v.ram} hot={ceiling} />

              {/* floor */}
              <line x1="90" y1={baseY + 2} x2="310" y2={baseY + 2} stroke="rgba(244,236,225,0.1)" strokeWidth="2" />

              {ceiling ? (
                <motion.text
                  x="210"
                  y="228"
                  textAnchor="middle"
                  fill="#e08a8a"
                  fontSize="11"
                  fontFamily="ui-monospace,monospace"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: [0.6, 1, 0.6] }}
                  transition={{ duration: 1.6, repeat: Infinity }}
                >
                  requests pile up · machine can’t grow further
                </motion.text>
              ) : (
                <text
                  x="210"
                  y="228"
                  textAnchor="middle"
                  fill="rgba(185,171,153,0.75)"
                  fontSize="10"
                  fontFamily="ui-monospace,monospace"
                >
                  blue in → process inside → green out
                </text>
              )}
            </>
          ) : (
            <>
              <text
                x="210"
                y="28"
                textAnchor="middle"
                fill="rgba(185,171,153,0.9)"
                fontSize="11"
                fontFamily="ui-monospace,monospace"
              >
                scale out · many machines
              </text>

              <rect
                x="160"
                y="48"
                width="100"
                height="28"
                rx="8"
                fill="rgba(126,180,212,0.12)"
                stroke="rgba(126,180,212,0.55)"
              />
              <text
                x="210"
                y="66"
                textAnchor="middle"
                fill="#7eb4d4"
                fontSize="11"
                fontFamily="ui-monospace,monospace"
              >
                load balancer
              </text>

              {Array.from({ length: hCount }, (_, i) => {
                const spread = hCount === 1 ? 0 : (i - (hCount - 1) / 2) * 110;
                const ax = 210 + spread;
                const ay = 150;
                return (
                  <g key={i}>
                    <line
                      x1="210"
                      y1="76"
                      x2={ax}
                      y2={ay - 36}
                      stroke="rgba(126,180,212,0.35)"
                      strokeWidth="1.5"
                      strokeDasharray="4 3"
                    />
                    <motion.rect
                      x={ax - 36}
                      y={ay - 34}
                      width="72"
                      height="56"
                      rx="12"
                      fill={`url(#${uid}-box)`}
                      stroke="rgba(232,177,90,0.5)"
                      initial={reduce ? false : { opacity: 0, y: ay - 20 }}
                      animate={{ opacity: 1, y: ay - 34 }}
                      transition={spring}
                    />
                    <text
                      x={ax}
                      y={ay - 8}
                      textAnchor="middle"
                      fill="#f4ece1"
                      fontSize="12"
                      fontFamily="Georgia,serif"
                    >
                      app
                    </text>
                    <text
                      x={ax}
                      y={ay + 8}
                      textAnchor="middle"
                      fill="rgba(232,177,90,0.9)"
                      fontSize="10"
                      fontFamily="ui-monospace,monospace"
                    >
                      #{i + 1}
                    </text>

                    {packets
                      .filter((p) => p % hCount === i)
                      .map((p) => {
                        const phase = (t * 0.55 + p * 0.13) % 1;
                        const x = 210 + (ax - 210) * phase;
                        const y = 76 + (ay - 36 - 76) * phase;
                        return (
                          <circle key={p} cx={x} cy={y} r="3" fill="#7eb4d4" opacity={0.4 + phase * 0.6} />
                        );
                      })}
                  </g>
                );
              })}

              {step >= 3 ? (
                <text
                  x="210"
                  y="214"
                  textAnchor="middle"
                  fill="#6fbf9a"
                  fontSize="11"
                  fontFamily="ui-monospace,monospace"
                >
                  keep state out of the box (Redis / DB)
                </text>
              ) : null}
            </>
          )}
        </svg>
      </div>

      <div className="mt-3 flex justify-center gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <button
            key={i}
            type="button"
            aria-label={`Step ${i + 1}`}
            onClick={() => {
              setPlaying(false);
              setStep(i);
            }}
            className={`h-1.5 rounded-full transition-all ${i === step ? "w-7 bg-saffron" : "w-1.5 bg-paper/20"}`}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={`${mode}-${step}`}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          {mode === "vertical" ? V_COPY[step] : H_COPY[step]}
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}

function ResourceMeter({
  x,
  y,
  label,
  pct,
  hot,
}: {
  x: number;
  y: number;
  label: string;
  pct: number;
  hot: boolean;
}) {
  const h = 110;
  const fill = (pct / 100) * h;
  return (
    <g>
      <rect x={x} y={y} width="12" height={h} rx="4" fill="rgba(244,236,225,0.08)" />
      <motion.rect
        x={x}
        width="12"
        rx="4"
        fill={hot ? "#e08a8a" : "#6fbf9a"}
        initial={false}
        animate={{ y: y + h - fill, height: fill }}
        transition={spring}
      />
      <text
        x={x + 6}
        y={y + h + 14}
        textAnchor="middle"
        fill="rgba(185,171,153,0.85)"
        fontSize="8"
        fontFamily="ui-monospace,monospace"
      >
        {label}
      </text>
    </g>
  );
}
