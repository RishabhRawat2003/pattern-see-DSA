"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useState } from "react";
import { spring } from "@/components/viz/motion";

const beats = [
  { label: "request lands", focus: "lb" },
  { label: "apps share the load", focus: "apps" },
  { label: "data is the hard part", focus: "db" },
  { label: "trade-offs, not templates", focus: "all" },
] as const;

export function SdHeroSketch() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(reduce ? beats.length - 1 : 0);
  const beat = beats[i];

  useEffect(() => {
    if (reduce) return;
    const t = window.setTimeout(() => setI((x) => (x + 1) % beats.length), 1600);
    return () => window.clearTimeout(t);
  }, [i, reduce]);

  const on = (key: string) => beat.focus === "all" || beat.focus === key;

  return (
    <div className="board relative overflow-hidden rounded-2xl border border-[var(--line)] p-5 sm:p-7">
      <div
        className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full opacity-40 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(232,177,90,0.35), transparent 70%)",
        }}
      />
      <p className="kicker">Live sketch · request path</p>
      <AnimatePresence mode="wait">
        <motion.p
          key={beat.label}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.22 }}
          className="display mt-3 text-xl italic text-paper/90 sm:text-2xl"
        >
          {beat.label}
        </motion.p>
      </AnimatePresence>

      <div className="relative mt-8 flex min-h-[168px] flex-col items-stretch justify-center gap-3 sm:mt-10">
        <Node
          label="clients"
          active={on("lb") || beat.focus === "all"}
          tone="sky"
        />
        <Flow active={on("lb") || beat.focus === "all"} />
        <Node
          label="load balancer"
          active={on("lb") || beat.focus === "all"}
          tone="sky"
        />
        <Flow active={on("apps") || beat.focus === "all"} />
        <div className="grid grid-cols-2 gap-2">
          <Node label="app A" active={on("apps") || beat.focus === "all"} tone="saffron" compact />
          <Node label="app B" active={on("apps") || beat.focus === "all"} tone="saffron" compact />
        </div>
        <Flow active={on("db") || beat.focus === "all"} hot={beat.focus === "db"} />
        <Node
          label="database"
          active={on("db") || beat.focus === "all"}
          tone="rose"
        />
      </div>

      <div className="mt-6 flex justify-center gap-1.5">
        {beats.map((_, idx) => (
          <span
            key={idx}
            className={`h-1 rounded-full transition-all ${
              idx === i ? "w-5 bg-saffron" : "w-1.5 bg-paper/20"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function Node({
  label,
  active,
  tone,
  compact,
}: {
  label: string;
  active: boolean;
  tone: "sky" | "saffron" | "rose";
  compact?: boolean;
}) {
  const border =
    tone === "sky"
      ? "border-sky/50"
      : tone === "rose"
        ? "border-rose-300/50"
        : "border-saffron/50";
  const bg =
    tone === "sky"
      ? "bg-sky/10"
      : tone === "rose"
        ? "bg-rose-400/10"
        : "bg-saffron/10";
  const text =
    tone === "sky" ? "text-sky" : tone === "rose" ? "text-rose-200" : "text-saffron";

  return (
    <motion.div
      animate={{
        opacity: active ? 1 : 0.35,
        scale: active ? 1 : 0.98,
        y: active ? 0 : 2,
      }}
      transition={spring}
      className={`rounded-xl border ${border} ${bg} px-3 text-center ${
        compact ? "py-2.5" : "py-3"
      }`}
    >
      <span className={`font-mono text-[11px] ${text}`}>{label}</span>
    </motion.div>
  );
}

function Flow({ active, hot }: { active: boolean; hot?: boolean }) {
  return (
    <div className="flex justify-center gap-1.5 py-0.5">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          animate={{
            opacity: active ? [0.2, 1, 0.2] : 0.15,
            y: active ? [0, 3, 0] : 0,
          }}
          transition={{
            duration: hot ? 0.7 : 1.1,
            repeat: Infinity,
            delay: i * 0.15,
            ease: "easeInOut",
          }}
          className={`block h-1.5 w-1.5 rounded-full ${
            hot ? "bg-rose-300" : "bg-saffron"
          }`}
        />
      ))}
    </div>
  );
}
