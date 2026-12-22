"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoShell } from "../DemoShell";
import { Caption, Code, Segmented, type Tone } from "../kit";

/**
 * Side-by-side option comparison. Each option scores the same metrics
 * (0–100, higher = more of that property) and lists strengths and costs.
 */

export type CompareOption = {
  id: string;
  label: string;
  scores: number[];
  values?: string[];
  good?: string[];
  bad?: string[];
  code?: string;
  verdict: string;
  tone?: Tone;
};

export type CompareConfig = {
  title: string;
  optionLabel?: string;
  /** Metric names; `invert` means lower is better (bar turns rose when high). */
  metrics: { label: string; invert?: boolean }[];
  options: CompareOption[];
};

const barTone = (score: number, invert?: boolean) => {
  const v = invert ? 100 - score : score;
  return v >= 66 ? "bg-jade/80" : v >= 36 ? "bg-saffron/80" : "bg-rose-300/80";
};

export function CompareDemo({ config }: { config: CompareConfig }) {
  const reduce = useReducedMotion();
  const [id, setId] = useState(config.options[0].id);
  const opt = config.options.find((o) => o.id === id) ?? config.options[0];

  return (
    <DemoShell title={config.title}>
      <Segmented
        label={config.optionLabel ?? "Option"}
        value={id}
        onChange={setId}
        options={config.options.map((o) => ({ value: o.id, label: o.label }))}
      />

      <ul className="mt-4 space-y-2.5" aria-label={`${opt.label} compared on ${config.metrics.length} properties`}>
        {config.metrics.map((m, i) => {
          const score = opt.scores[i] ?? 0;
          return (
            <li key={m.label} className="grid grid-cols-[8.5rem_1fr_auto] items-center gap-3 text-xs sm:grid-cols-[10rem_1fr_auto]">
              <span className="text-paper/80">{m.label}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-paper/[0.06]">
                <motion.span
                  className={`block h-full rounded-full ${barTone(score, m.invert)}`}
                  initial={false}
                  animate={{ width: `${Math.max(4, score)}%` }}
                  transition={{ duration: reduce ? 0 : 0.35 }}
                />
              </span>
              <span className="min-w-[4.5rem] text-right font-mono text-[11px] text-muted">
                {opt.values?.[i] ?? `${score}`}
              </span>
            </li>
          );
        })}
      </ul>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={opt.id}
          initial={reduce ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
        >
          {opt.good?.length || opt.bad?.length ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-jade/25 bg-jade/[0.05] p-3">
                <p className="font-mono text-[11px] uppercase tracking-wider text-jade">Strengths</p>
                <ul className="mt-1.5 space-y-1 text-[13px] leading-5 text-paper/85">
                  {opt.good?.map((g) => <li key={g}>+ {g}</li>)}
                </ul>
              </div>
              <div className="rounded-lg border border-rose-300/25 bg-rose-300/[0.05] p-3">
                <p className="font-mono text-[11px] uppercase tracking-wider text-rose-300">Costs</p>
                <ul className="mt-1.5 space-y-1 text-[13px] leading-5 text-paper/85">
                  {opt.bad?.map((b) => <li key={b}>− {b}</li>)}
                </ul>
              </div>
            </div>
          ) : null}
          {opt.code ? <Code className="mt-3">{opt.code}</Code> : null}
        </motion.div>
      </AnimatePresence>

      <Caption tone={opt.tone}>{opt.verdict}</Caption>
    </DemoShell>
  );
}
