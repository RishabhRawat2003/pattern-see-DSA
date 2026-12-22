"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoShell } from "../DemoShell";
import { C, Caption, MONO, Stage, Stat, Stats, type Tone } from "../kit";

/**
 * Layered architecture builder: each layer adds components and edges to the
 * diagram, with a note and stats explaining what that layer buys you.
 */

export type ArchNode = { id: string; label: string; sub?: string; x: number; y: number; layer: number; w?: number };
export type ArchEdge = { from: string; to: string; layer: number; async?: boolean; label?: string };
export type ArchLayer = {
  label: string;
  note: string;
  stats?: { label: string; value: string; tone?: Tone; hint?: string }[];
};
export type ArchConfig = {
  title: string;
  nodes: ArchNode[];
  edges: ArchEdge[];
  layers: ArchLayer[];
  height?: number;
};

export function ArchDemo({ config }: { config: ArchConfig }) {
  const reduce = useReducedMotion();
  const [layer, setLayer] = useState(0);
  const h = config.height ?? 240;
  const L = config.layers[layer];
  const node = (id: string) => config.nodes.find((n) => n.id === id);

  return (
    <DemoShell title={config.title}>
      <div role="group" aria-label="Architecture layers" className="flex flex-wrap gap-1.5">
        {config.layers.map((l, i) => (
          <button
            key={l.label}
            type="button"
            aria-pressed={i === layer}
            onClick={() => setLayer(i)}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors ${
              i === layer
                ? "border-saffron/60 bg-saffron/10 text-paper"
                : i < layer
                  ? "border-jade/30 text-paper/75 hover:text-paper"
                  : "border-[var(--line)] text-muted hover:text-paper"
            }`}
          >
            <span className="font-mono text-[10px] opacity-70">{i + 1}</span>
            {l.label}
          </button>
        ))}
      </div>

      <Stage className="mt-3">
        <svg viewBox={`0 0 420 ${h}`} className="h-auto w-full" role="img" aria-label={`Architecture at step ${layer + 1}: ${L.label}`}>
          <defs>
            <marker id="arch-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0,0 L8,4 L0,8 z" fill="rgba(244,236,225,0.45)" />
            </marker>
          </defs>
          {config.edges
            .filter((e) => e.layer <= layer)
            .map((e) => {
              const a = node(e.from);
              const b = node(e.to);
              if (!a || !b) return null;
              const fresh = e.layer === layer && layer > 0;
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const len = Math.hypot(dx, dy) || 1;
              const padA = Math.abs(dx) / len > 0.6 ? (a.w ?? 80) / 2 + 2 : 18;
              const padB = Math.abs(dx) / len > 0.6 ? (b.w ?? 80) / 2 + 4 : 20;
              const x1 = a.x + (dx / len) * padA;
              const y1 = a.y + (dy / len) * padA * (Math.abs(dy) / len > 0.6 ? 1 : 0.4);
              const x2 = b.x - (dx / len) * padB;
              const y2 = b.y - (dy / len) * padB * (Math.abs(dy) / len > 0.6 ? 1 : 0.4);
              return (
                <g key={`${e.from}-${e.to}`}>
                  <motion.line
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={fresh ? C.saffron : "rgba(244,236,225,0.3)"}
                    strokeWidth={fresh ? 1.5 : 1}
                    strokeDasharray={e.async ? "4 4" : undefined}
                    markerEnd="url(#arch-arrow)"
                    initial={reduce || !fresh ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                  />
                  {e.label ? (
                    <text x={(x1 + x2) / 2 + 4} y={(y1 + y2) / 2 - 4} fill={fresh ? C.saffron : C.muted} fontSize={8.5} fontFamily={MONO}>
                      {e.label}
                    </text>
                  ) : null}
                </g>
              );
            })}
          {config.nodes
            .filter((n) => n.layer <= layer)
            .map((n) => {
              const fresh = n.layer === layer && layer > 0;
              const w = n.w ?? 80;
              return (
                <motion.g
                  key={n.id}
                  initial={reduce || !fresh ? false : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  style={{ transformOrigin: `${n.x}px ${n.y}px` }}
                >
                  <rect
                    x={n.x - w / 2}
                    y={n.y - 16}
                    width={w}
                    height={32}
                    rx={8}
                    fill={fresh ? "rgba(232,177,90,0.14)" : "rgba(20,18,16,0.95)"}
                    stroke={fresh ? C.saffron : "rgba(244,236,225,0.25)"}
                    strokeWidth={fresh ? 1.5 : 1}
                  />
                  <text x={n.x} y={n.sub ? n.y - 1 : n.y + 4} textAnchor="middle" fill={C.paper} fontSize={10} fontFamily={MONO}>
                    {n.label}
                  </text>
                  {n.sub ? (
                    <text x={n.x} y={n.y + 10} textAnchor="middle" fill={C.muted} fontSize={8} fontFamily={MONO}>
                      {n.sub}
                    </text>
                  ) : null}
                </motion.g>
              );
            })}
        </svg>
      </Stage>
      <p className="mt-2 text-[11px] text-muted">
        <span className="text-saffron">■</span> added in this step · dashed lines are asynchronous
      </p>

      <Caption>{L.note}</Caption>
      {L.stats?.length ? (
        <Stats>
          {L.stats.map((s) => (
            <Stat key={s.label} label={s.label} value={s.value} tone={s.tone} hint={s.hint} />
          ))}
        </Stats>
      ) : null}
    </DemoShell>
  );
}
