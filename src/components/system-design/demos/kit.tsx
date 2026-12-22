"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { type ReactNode, useEffect, useRef } from "react";
import { useDemoVisible } from "./visibility";

/** Shared building blocks for the Week 2+ demos. */

export const MONO = "ui-monospace, SFMono-Regular, Menlo, monospace";

export const C = {
  paper: "#f4ece1",
  muted: "rgba(185,171,153,0.9)",
  faint: "rgba(244,236,225,0.12)",
  saffron: "#e8b15a",
  jade: "#6fbf9a",
  sky: "#7eb4d4",
  rose: "#e08a8a",
} as const;

export type Tone = "good" | "warn" | "bad" | "info" | "neutral";

const toneText: Record<Tone, string> = {
  good: "text-jade",
  warn: "text-saffron",
  bad: "text-rose-300",
  info: "text-sky",
  neutral: "text-paper",
};

const toneBorder: Record<Tone, string> = {
  good: "border-jade/35 bg-jade/[0.07]",
  warn: "border-saffron/35 bg-saffron/[0.07]",
  bad: "border-rose-300/35 bg-rose-300/[0.07]",
  info: "border-sky/35 bg-sky/[0.07]",
  neutral: "border-[var(--line)] bg-paper/[0.03]",
};

/** Runs `tick` every `ms` while `active`. Skips when reduced motion is on unless `force`. */
export function useTicker(active: boolean, ms: number, tick: () => void) {
  const ref = useRef(tick);
  const visible = useDemoVisible();
  useEffect(() => {
    ref.current = tick;
  });
  useEffect(() => {
    if (!active || !visible) return;
    const id = window.setInterval(() => ref.current(), ms);
    return () => window.clearInterval(id);
  }, [active, ms, visible]);
}

/**
 * Deterministic pseudo-random in [0,1) for a given seed.
 * Rounded to 1e-8: Math.sin differs in the last bits between Node and browsers,
 * and unrounded values rendered into SVG attributes cause hydration mismatches.
 */
export function prand(seed: number) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return Math.min(0.99999999, Math.round((x - Math.floor(x)) * 1e8) / 1e8);
}

export function Stage({
  children,
  glow = "sky",
  className = "",
}: {
  children: ReactNode;
  glow?: "sky" | "jade" | "saffron" | "rose";
  className?: string;
}) {
  const g = {
    sky: "rgba(126,180,212,0.09)",
    jade: "rgba(111,191,154,0.09)",
    saffron: "rgba(232,177,90,0.09)",
    rose: "rgba(224,138,138,0.09)",
  }[glow];
  return (
    <div
      className={`overflow-hidden rounded-xl border border-[var(--line)] ${className}`}
      style={{ background: `radial-gradient(ellipse at 50% 0%, ${g}, transparent 60%)` }}
    >
      {children}
    </div>
  );
}

export function Stat({
  label,
  value,
  tone = "neutral",
  hint,
}: {
  label: string;
  value: ReactNode;
  tone?: Tone;
  hint?: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-[var(--line)] bg-paper/[0.03] px-3 py-2.5">
      <p className="font-mono text-[11px] uppercase tracking-wider text-muted">{label}</p>
      <p className={`mt-1 font-mono text-sm ${toneText[tone]}`}>{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] leading-4 text-muted">{hint}</p> : null}
    </div>
  );
}

export function Stats({ children }: { children: ReactNode }) {
  return <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">{children}</div>;
}

/** Live caption under a demo; announced politely to screen readers. */
export function Caption({ children, tone }: { children: ReactNode; tone?: Tone }) {
  return (
    <p
      aria-live="polite"
      className={`mt-4 text-sm leading-6 ${tone ? toneText[tone] : "text-muted"}`}
    >
      {children}
    </p>
  );
}

export function Chip({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[11px] ${toneBorder[tone]} ${toneText[tone]}`}
    >
      {children}
    </span>
  );
}

export function Box({
  children,
  tone = "neutral",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <div className={`rounded-lg border px-3 py-2 ${toneBorder[tone]} ${className}`}>{children}</div>
  );
}

/** A monospace code/HTTP block. */
export function Code({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <pre
      className={`viz-scroll whitespace-pre rounded-lg border border-[var(--line)] bg-black/30 px-3 py-2.5 font-mono text-[12px] leading-5 text-paper/85 ${className}`}
    >
      {children}
    </pre>
  );
}

/** Small labelled group of buttons inside a demo body (not the header). */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-muted">{label}</span>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={`min-h-8 cursor-pointer rounded-lg px-2.5 text-xs transition-colors ${
              on
                ? "bg-paper/90 text-ink"
                : "border border-[var(--line)] text-muted hover:text-paper"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** A dot that travels between two points (SVG). */
export function Packet({
  from,
  to,
  color = C.saffron,
  r = 5,
  duration = 0.6,
  delay = 0,
}: {
  from: [number, number];
  to: [number, number];
  color?: string;
  r?: number;
  duration?: number;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.circle
      r={r}
      cx={to[0]}
      cy={to[1]}
      fill={color}
      initial={reduce ? { cx: to[0], cy: to[1] } : { cx: from[0], cy: from[1], opacity: 0 }}
      animate={{ cx: to[0], cy: to[1], opacity: 1 }}
      transition={reduce ? { duration: 0 } : { duration, delay, ease: "easeInOut" }}
    />
  );
}

export function SvgNode({
  x,
  y,
  w = 84,
  h = 36,
  label,
  sub,
  tone = "neutral",
  dim,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  label: string;
  sub?: string;
  tone?: Tone;
  dim?: boolean;
}) {
  const stroke = {
    good: C.jade,
    warn: C.saffron,
    bad: C.rose,
    info: C.sky,
    neutral: "rgba(244,236,225,0.28)",
  }[tone];
  return (
    <g opacity={dim ? 0.35 : 1}>
      <rect
        x={x - w / 2}
        y={y - h / 2}
        width={w}
        height={h}
        rx={9}
        fill="rgba(20,18,16,0.9)"
        stroke={stroke}
        strokeWidth={1.3}
      />
      <text
        x={x}
        y={sub ? y - 2 : y + 4}
        textAnchor="middle"
        fill={C.paper}
        fontSize={11}
        fontFamily={MONO}
      >
        {label}
      </text>
      {sub ? (
        <text x={x} y={y + 11} textAnchor="middle" fill={C.muted} fontSize={9} fontFamily={MONO}>
          {sub}
        </text>
      ) : null}
    </g>
  );
}

export function SvgLine({
  from,
  to,
  active,
  color = C.saffron,
  dashed,
}: {
  from: [number, number];
  to: [number, number];
  active?: boolean;
  color?: string;
  dashed?: boolean;
}) {
  return (
    <line
      x1={from[0]}
      y1={from[1]}
      x2={to[0]}
      y2={to[1]}
      stroke={active ? color : "rgba(244,236,225,0.14)"}
      strokeWidth={active ? 1.6 : 1}
      strokeDasharray={dashed ? "4 4" : undefined}
    />
  );
}
