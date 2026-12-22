"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoShell } from "./DemoShell";
import { Caption, Segmented, Stat, Stats } from "./kit";

type Variant = "slow" | "parallel";
type Span = { id: string; svc: string; name: string; start: number; dur: number; depth: number; critical?: boolean; err?: boolean };

const TRACES: Record<Variant, Span[]> = {
  slow: [
    { id: "a", svc: "gateway", name: "POST /checkout", start: 0, dur: 2140, depth: 0, critical: true },
    { id: "b", svc: "orders", name: "createOrder", start: 20, dur: 2100, depth: 1, critical: true },
    { id: "c", svc: "postgres", name: "INSERT orders", start: 40, dur: 18, depth: 2 },
    { id: "d", svc: "inventory", name: "reserve", start: 70, dur: 120, depth: 2 },
    { id: "e", svc: "fraud", name: "score", start: 200, dur: 1800, depth: 2, critical: true },
    { id: "f", svc: "fraud-ml", name: "model.predict", start: 220, dur: 1760, depth: 3, critical: true },
    { id: "g", svc: "payments", name: "charge", start: 2010, dur: 95, depth: 2 },
  ],
  parallel: [
    { id: "a", svc: "gateway", name: "POST /checkout", start: 0, dur: 520, depth: 0, critical: true },
    { id: "b", svc: "orders", name: "createOrder", start: 20, dur: 480, depth: 1, critical: true },
    { id: "c", svc: "postgres", name: "INSERT orders", start: 40, dur: 18, depth: 2 },
    { id: "d", svc: "inventory", name: "reserve", start: 70, dur: 120, depth: 2 },
    { id: "e", svc: "fraud", name: "score (cached model, 300ms timeout)", start: 70, dur: 290, depth: 2, critical: true },
    { id: "f", svc: "fraud-ml", name: "model.predict", start: 80, dur: 260, depth: 3, critical: true },
    { id: "g", svc: "payments", name: "charge", start: 370, dur: 95, depth: 2, critical: true },
  ],
};

export function TraceDemo() {
  const reduce = useReducedMotion();
  const [variant, setVariant] = useState<Variant>("slow");
  const [selected, setSelected] = useState("e");
  const spans = TRACES[variant];
  const total = spans[0].dur;
  const sel = spans.find((s) => s.id === selected) ?? spans[0];

  return (
    <DemoShell title={`Trace 4bf92f… · ${total.toLocaleString("en-US")}ms`}>
      <Segmented
        label="Version"
        value={variant}
        onChange={setVariant}
        options={[
          { value: "slow", label: "Before" },
          { value: "parallel", label: "After fix" },
        ]}
      />

      <ol className="mt-4 grid gap-1" aria-label="Spans">
        {spans.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => setSelected(s.id)}
              aria-pressed={selected === s.id}
              className={`grid min-h-9 w-full cursor-pointer grid-cols-[7.5rem_1fr] items-center gap-2 rounded-md px-1.5 text-left transition-colors ${
                selected === s.id ? "bg-paper/[0.07]" : "hover:bg-paper/[0.04]"
              }`}
            >
              <span className="truncate font-mono text-[11px] text-muted" style={{ paddingLeft: s.depth * 8 }}>
                {s.svc}
              </span>
              <span className="relative h-5">
                <motion.span
                  key={`${variant}-${s.id}`}
                  initial={reduce ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.35, delay: reduce ? 0 : i * 0.05 }}
                  style={{ left: `${(s.start / total) * 100}%`, width: `${Math.max(0.8, (s.dur / total) * 100)}%`, transformOrigin: "left" }}
                  className={`absolute top-0.5 h-4 rounded-sm ${s.critical ? "bg-saffron/80" : "bg-sky/50"}`}
                />
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-2 font-mono text-[11px] text-muted">
        <span className="text-saffron">■</span> critical path · <span className="text-sky">■</span> other spans · select a span for details
      </p>

      <Stats>
        <Stat label="Selected span" value={`${sel.svc}.${sel.name.split(" ")[0]}`} />
        <Stat label="Duration" value={`${sel.dur.toLocaleString("en-US")}ms`} tone={sel.dur > 1000 ? "bad" : sel.dur > 250 ? "warn" : "good"} />
        <Stat label="Share of request" value={`${Math.round((sel.dur / total) * 100)}%`} tone={sel.critical && sel.depth > 0 ? "warn" : "neutral"} />
      </Stats>

      <Caption tone={variant === "slow" ? "bad" : "good"}>
        {variant === "slow"
          ? "Logs say every service is “up”. The trace shows checkout spends 1.8s of 2.1s waiting on fraud scoring, which runs sequentially before payment — the critical path."
          : "Fraud scoring now runs in parallel with the inventory reservation, with a cached model and a 300ms timeout. Checkout drops from 2.1s to 0.5s."}
      </Caption>
    </DemoShell>
  );
}
