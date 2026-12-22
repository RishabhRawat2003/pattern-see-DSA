"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";

type Model = "strong" | "eventual" | "raw";

const PROFILE = {
  old: "Bio: coffee + code",
  next: "Bio: systems nerd",
};

export function ConsistencyDemo() {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const [model, setModel] = useState<Model>("eventual");
  const [playing, setPlaying] = useState(!reduce);
  const [step, setStep] = useState(0);

  // steps: 0 idle old, 1 write primary, 2 user reads, 3 replica catches up
  useEffect(() => {
    if (!playing || reduce) return;
    const holds = [1200, 1400, 1800, 2200];
    const id = window.setTimeout(() => setStep((s) => (s >= 3 ? 0 : s + 1)), holds[step]);
    return () => window.clearTimeout(id);
  }, [playing, reduce, step, model]);

  const primary = step >= 1 ? PROFILE.next : PROFILE.old;
  const replica = model === "strong" || step >= 3 ? primary : PROFILE.old;

  let readSource: "primary" | "replica" = "replica";
  let seen = PROFILE.old;
  let surprise = false;

  if (step >= 2) {
    if (model === "strong" || model === "raw") {
      readSource = "primary";
      seen = primary;
    } else {
      readSource = "replica";
      seen = replica;
      surprise = step === 2 && replica !== primary;
    }
  }

  return (
    <DemoShell
      title="Replica lag · what does the user see?"
      controls={
        <>
          <DemoBtn active={model === "eventual"} onClick={() => {
            setModel("eventual");
            setStep(0);
          }}>
            Eventual
          </DemoBtn>
          <DemoBtn active={model === "raw"} onClick={() => {
            setModel("raw");
            setStep(0);
          }}>
            Read-your-writes
          </DemoBtn>
          <DemoBtn active={model === "strong"} onClick={() => {
            setModel("strong");
            setStep(0);
          }}>
            Strong
          </DemoBtn>
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_50%_0%,rgba(126,180,212,0.07),transparent_55%)]">
        <svg viewBox="0 0 420 230" className="h-[230px] w-full sm:h-[270px]" aria-hidden>
          <defs>
            <linearGradient id={`${uid}-db`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(232,177,90,0.28)" />
              <stop offset="100%" stopColor="rgba(232,177,90,0.08)" />
            </linearGradient>
            <filter id={`${uid}-glow`}>
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <text x="210" y="22" textAnchor="middle" fill="rgba(185,171,153,0.9)" fontSize="11" fontFamily="ui-monospace,monospace">
            update profile → immediate refresh
          </text>

          {/* user */}
          <circle cx="48" cy="120" r="16" fill="rgba(126,180,212,0.2)" stroke="#7eb4d4" strokeWidth="1.5" />
          <text x="48" y="124" textAnchor="middle" fill="#f4ece1" fontSize="10" fontFamily="ui-monospace,monospace">
            you
          </text>

          {/* primary */}
          <DbBox
            x={140}
            y={50}
            title="Primary"
            value={primary}
            uid={uid}
            hot={step === 1}
            lag={false}
          />

          {/* replica */}
          <DbBox
            x={290}
            y={50}
            title="Replica"
            value={replica}
            uid={uid}
            hot={step === 3}
            lag={primary !== replica}
          />

          {/* replication arrow */}
          <motion.line
            x1="248"
            y1="100"
            x2="290"
            y2="100"
            stroke={primary === replica ? "rgba(111,191,154,0.55)" : "rgba(232,177,90,0.45)"}
            strokeWidth="2"
            strokeDasharray={primary === replica ? "0" : "5 4"}
            animate={{ opacity: primary === replica ? 1 : [0.35, 1, 0.35] }}
            transition={{ duration: 1, repeat: Infinity }}
          />
          <text
            x="270"
            y="88"
            textAnchor="middle"
            fill={primary === replica ? "#6fbf9a" : "#e8b15a"}
            fontSize="9"
            fontFamily="ui-monospace,monospace"
          >
            {primary === replica ? "synced" : "lag"}
          </text>

          {/* write pulse */}
          {step === 1 ? (
            <motion.circle
              cx="48"
              cy="120"
              r="5"
              fill="#e8b15a"
              initial={{ cx: 48, cy: 120, opacity: 1 }}
              animate={{ cx: [48, 180], cy: [120, 90], opacity: [1, 0.3] }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              filter={`url(#${uid}-glow)`}
            />
          ) : null}

          {/* read pulse */}
          {step === 2 ? (
            <motion.circle
              cx="48"
              cy="120"
              r="5"
              fill={surprise ? "#e08a8a" : "#7eb4d4"}
              initial={{ cx: 48, cy: 120, opacity: 1 }}
              animate={{
                cx: [48, readSource === "primary" ? 180 : 330],
                cy: [120, 110],
                opacity: [1, 0.4],
              }}
              transition={{ duration: 0.85, ease: "easeOut" }}
            />
          ) : null}

          {/* phone / result card */}
          <rect x="120" y="160" width="200" height="44" rx="12" fill="rgba(244,236,225,0.04)" stroke="rgba(244,236,225,0.12)" />
          <text x="220" y="178" textAnchor="middle" fill="rgba(185,171,153,0.85)" fontSize="9" fontFamily="ui-monospace,monospace">
            {step < 2 ? "before refresh" : `read ← ${readSource}`}
          </text>
          <text
            x="220"
            y="194"
            textAnchor="middle"
            fill={surprise ? "#e08a8a" : "#f4ece1"}
            fontSize="11"
            fontFamily="ui-monospace,monospace"
          >
            {step < 2 ? PROFILE.old : seen}
          </text>

          <text
            x="210"
            y="222"
            textAnchor="middle"
            fill={surprise ? "#e08a8a" : step === 3 ? "#6fbf9a" : "rgba(185,171,153,0.85)"}
            fontSize="11"
            fontFamily="ui-monospace,monospace"
          >
            {step === 0 && "ready to save a new bio"}
            {step === 1 && "WRITE committed on primary"}
            {step === 2 && (surprise ? "stale read — replica lag!" : "user sees the new bio")}
            {step === 3 && "replica caught up"}
          </text>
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
          key={`${model}-${step}`}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          {model === "eventual" &&
            (step === 2
              ? "Eventual consistency: the write succeeded, but a replica read still shows the old bio — confusing UX."
              : "Replicas converge later. Fine for view counts; awkward right after a user edits their own profile.")}
          {model === "raw" &&
            "Read-your-writes: after this user writes, send their reads to the primary (or wait) so they always see their update."}
          {model === "strong" &&
            "Strong consistency: every read waits for / sees the latest write. Safest for inventory and balances; usually slower / costlier."}
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}

function DbBox({
  x,
  y,
  title,
  value,
  uid,
  hot,
  lag,
}: {
  x: number;
  y: number;
  title: string;
  value: string;
  uid: string;
  hot: boolean;
  lag: boolean;
}) {
  return (
    <motion.g>
      <motion.rect
        x={x}
        y={y}
        width="108"
        height="88"
        rx="14"
        fill={`url(#${uid}-db)`}
        stroke={lag ? "rgba(232,177,90,0.65)" : hot ? "rgba(111,191,154,0.7)" : "rgba(232,177,90,0.45)"}
        strokeWidth={hot ? 2 : 1.5}
        animate={{ scale: hot ? 1.03 : 1 }}
        transition={spring}
      />
      <text x={x + 54} y={y + 24} textAnchor="middle" fill="#f4ece1" fontSize="12" fontFamily="Georgia,serif">
        {title}
      </text>
      <text
        x={x + 54}
        y={y + 52}
        textAnchor="middle"
        fill={lag ? "#e8b15a" : "#6fbf9a"}
        fontSize="9"
        fontFamily="ui-monospace,monospace"
      >
        {value.length > 18 ? `${value.slice(0, 16)}…` : value}
      </text>
      <text
        x={x + 54}
        y={y + 72}
        textAnchor="middle"
        fill="rgba(185,171,153,0.8)"
        fontSize="8"
        fontFamily="ui-monospace,monospace"
      >
        {lag ? "stale" : "fresh"}
      </text>
    </motion.g>
  );
}
