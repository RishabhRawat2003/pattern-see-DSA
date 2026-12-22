"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoShell } from "../DemoShell";
import { C, Caption, MONO, Stage, type Tone } from "../kit";

/**
 * Clickable state machine. Learners fire events; illegal transitions are
 * rejected, which is the point: state machines protect invariants.
 */

export type SmState = { id: string; label: string; x: number; y: number; tone?: Tone; note: string };
export type SmEvent = {
  id: string;
  label: string;
  from: string[];
  to: string;
  note?: string;
  /** Shown when the event is fired from a state that does not allow it. */
  rejectNote?: string;
};
export type SmConfig = {
  title: string;
  states: SmState[];
  events: SmEvent[];
  initial: string;
  height?: number;
};

const TONE_STROKE: Record<Tone, string> = {
  good: C.jade,
  warn: C.saffron,
  bad: C.rose,
  info: C.sky,
  neutral: "rgba(244,236,225,0.3)",
};

let logKey = 0;

export function StateMachineDemo({ config }: { config: SmConfig }) {
  const reduce = useReducedMotion();
  const [cur, setCur] = useState(config.initial);
  const [log, setLog] = useState<{ k: number; ok: boolean; text: string }[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const state = config.states.find((s) => s.id === cur) ?? config.states[0];
  const pos = (id: string) => config.states.find((s) => s.id === id) ?? config.states[0];
  const h = config.height ?? 220;

  const edges = Array.from(
    new Map(
      config.events.flatMap((e) => e.from.map((f) => [`${f}>${e.to}`, { from: f, to: e.to }] as const)),
    ).values(),
  ).filter((e) => e.from !== e.to);

  const fire = (e: SmEvent) => {
    const ok = e.from.includes(cur);
    const text = ok
      ? `${e.label}: ${pos(cur).label} → ${pos(e.to).label}. ${e.note ?? ""}`
      : `${e.label} rejected — not allowed from “${pos(cur).label}”.${e.rejectNote ? ` ${e.rejectNote}` : ""}`;
    setMessage({ ok, text });
    setLog((l) => [...l.slice(-5), { k: ++logKey, ok, text: ok ? `${pos(cur).label} → ${pos(e.to).label}` : `✕ ${e.label} from ${pos(cur).label}` }]);
    if (ok) setCur(e.to);
  };

  return (
    <DemoShell title={config.title}>
      <Stage>
        <svg viewBox={`0 0 420 ${h}`} className="h-auto w-full" role="img" aria-label={`Current state: ${state.label}`}>
          <defs>
            <marker id="sm-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0,0 L8,4 L0,8 z" fill="rgba(244,236,225,0.35)" />
            </marker>
          </defs>
          {edges.map((e) => {
            const a = pos(e.from);
            const b = pos(e.to);
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const len = Math.hypot(dx, dy) || 1;
            const pad = 34;
            // offset parallel edges slightly so A→B and B→A do not overlap
            const ox = (-dy / len) * 5;
            const oy = (dx / len) * 5;
            return (
              <line
                key={`${e.from}>${e.to}`}
                x1={a.x + (dx / len) * pad + ox}
                y1={a.y + (dy / len) * (pad * 0.55) + oy}
                x2={b.x - (dx / len) * pad + ox}
                y2={b.y - (dy / len) * (pad * 0.55) + oy}
                stroke="rgba(244,236,225,0.2)"
                strokeWidth={1}
                markerEnd="url(#sm-arrow)"
              />
            );
          })}
          {config.states.map((s) => {
            const active = s.id === cur;
            const stroke = TONE_STROKE[s.tone ?? "neutral"];
            return (
              <g key={s.id}>
                {active && !reduce ? (
                  <motion.rect
                    x={s.x - 46}
                    y={s.y - 17}
                    width={92}
                    height={34}
                    rx={17}
                    fill="none"
                    stroke={stroke}
                    initial={{ opacity: 0.8, scale: 1 }}
                    animate={{ opacity: 0, scale: 1.25 }}
                    transition={{ duration: 1.4, repeat: Infinity }}
                    style={{ transformOrigin: `${s.x}px ${s.y}px` }}
                  />
                ) : null}
                <rect
                  x={s.x - 44}
                  y={s.y - 15}
                  width={88}
                  height={30}
                  rx={15}
                  fill={active ? "rgba(232,177,90,0.16)" : "rgba(20,18,16,0.95)"}
                  stroke={active ? C.saffron : stroke}
                  strokeWidth={active ? 1.8 : 1.1}
                />
                <text x={s.x} y={s.y + 4} textAnchor="middle" fill={active ? C.paper : C.muted} fontSize={10} fontFamily={MONO}>
                  {s.label}
                </text>
              </g>
            );
          })}
        </svg>
      </Stage>

      <div role="group" aria-label="Events" className="mt-3 flex flex-wrap gap-1.5">
        {config.events.map((e) => {
          const allowed = e.from.includes(cur);
          return (
            <button
              key={e.id}
              type="button"
              onClick={() => fire(e)}
              className={`min-h-9 cursor-pointer rounded-lg border px-3 text-xs transition-colors ${
                allowed
                  ? "border-saffron/45 text-paper hover:bg-saffron/10"
                  : "border-[var(--line)] text-muted/70 hover:text-muted"
              }`}
            >
              {e.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setCur(config.initial);
            setLog([]);
            setMessage(null);
          }}
          className="min-h-9 cursor-pointer rounded-lg px-3 text-xs text-muted underline-offset-2 hover:text-paper hover:underline"
        >
          Reset
        </button>
      </div>

      <Caption tone={message ? (message.ok ? undefined : "bad") : undefined}>
        {message ? message.text : state.note}
      </Caption>
      {message?.ok ? <p className="mt-1 text-sm leading-6 text-muted">{state.note}</p> : null}

      {log.length ? (
        <ol className="mt-3 flex flex-wrap gap-1.5" aria-label="Transition history">
          <AnimatePresence initial={false}>
            {log.map((l) => (
              <motion.li
                key={l.k}
                initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`rounded-md border px-2 py-0.5 font-mono text-[11px] ${
                  l.ok ? "border-[var(--line)] text-paper/75" : "border-rose-300/40 text-rose-300"
                }`}
              >
                {l.text}
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      ) : null}
    </DemoShell>
  );
}
