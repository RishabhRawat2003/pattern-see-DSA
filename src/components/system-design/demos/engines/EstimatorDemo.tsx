"use client";

import { useId, useState } from "react";
import { DemoShell } from "../DemoShell";
import { Caption, Stat, Stats, type Tone } from "../kit";

/** Slider-driven back-of-the-envelope calculator. */

export type EstInput = {
  id: string;
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  /** Formats the slider value for display. */
  format?: (v: number) => string;
};

export type EstOutput = { label: string; value: string; tone?: Tone; hint?: string };

export type EstConfig = {
  title: string;
  inputs: EstInput[];
  compute: (v: Record<string, number>) => { outputs: EstOutput[]; note: string; tone?: Tone };
};

export function fmtNum(n: number) {
  if (n >= 1e12) return `${(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  if (n >= 10) return String(Math.round(n));
  return n.toFixed(1);
}

export function fmtBytes(b: number) {
  const u = ["B", "KB", "MB", "GB", "TB", "PB"];
  let i = 0;
  while (b >= 1000 && i < u.length - 1) {
    b /= 1000;
    i++;
  }
  return `${b >= 10 ? Math.round(b) : b.toFixed(1)} ${u[i]}`;
}

export function EstimatorDemo({ config }: { config: EstConfig }) {
  const uid = useId();
  const [vals, setVals] = useState<Record<string, number>>(() =>
    Object.fromEntries(config.inputs.map((i) => [i.id, i.value])),
  );
  const r = config.compute(vals);

  return (
    <DemoShell title={config.title}>
      <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {config.inputs.map((inp) => {
          const v = vals[inp.id];
          const id = `${uid}-${inp.id}`;
          return (
            <div key={inp.id}>
              <label htmlFor={id} className="flex items-baseline justify-between gap-2 text-xs">
                <span className="text-paper/80">{inp.label}</span>
                <span className="font-mono text-saffron">{inp.format ? inp.format(v) : fmtNum(v)}</span>
              </label>
              <input
                id={id}
                type="range"
                min={inp.min}
                max={inp.max}
                step={inp.step}
                value={v}
                onChange={(e) => setVals((p) => ({ ...p, [inp.id]: Number(e.target.value) }))}
                className="mt-1.5 w-full cursor-pointer accent-[var(--saffron)]"
              />
            </div>
          );
        })}
      </div>
      <Stats>
        {r.outputs.map((o) => (
          <Stat key={o.label} label={o.label} value={o.value} tone={o.tone} hint={o.hint} />
        ))}
      </Stats>
      <Caption tone={r.tone}>{r.note}</Caption>
    </DemoShell>
  );
}
