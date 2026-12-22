"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";

type Level = "unsafe" | "locked" | "versioned";

export function IsolationDemo() {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const [level, setLevel] = useState<Level>("unsafe");
  const [playing, setPlaying] = useState(!reduce);
  const [step, setStep] = useState(0);

  // lost-update story: both read 1000, both write 900 — one debit lost unless protected
  useEffect(() => {
    if (!playing || reduce) return;
    const max = level === "unsafe" ? 4 : 5;
    const holds = [1100, 1300, 1300, 1400, 1600, 2000];
    const id = window.setTimeout(() => setStep((s) => (s >= max ? 0 : s + 1)), holds[step]);
    return () => window.clearTimeout(id);
  }, [playing, reduce, step, level]);

  const start = 1000;
  let stored = start;
  let t1Local = start;
  let t2Local = start;
  let note = "";

  if (level === "unsafe") {
    if (step >= 1) t1Local = start; // T1 read
    if (step >= 2) t2Local = start; // T2 read
    if (step >= 3) {
      t1Local = 900;
      stored = 900; // T1 write
    }
    if (step >= 4) {
      t2Local = 900;
      stored = 900; // T2 write overwrites — lost update (should be 800)
      note = "lost update · expected ₹800";
    }
  } else if (level === "locked") {
    if (step >= 1) t1Local = start;
    if (step >= 2) {
      t1Local = 900;
      stored = 900;
    }
    if (step >= 3) note = "T2 waits · row locked";
    if (step >= 4) {
      t2Local = 900; // reads after lock release
    }
    if (step >= 5) {
      t2Local = 800;
      stored = 800;
      note = "both debits applied";
    }
  } else {
    // versioned / optimistic
    if (step >= 1) {
      t1Local = start;
      t2Local = start;
    }
    if (step >= 2) {
      t1Local = 900;
      stored = 900; // T1 commits v2
    }
    if (step >= 3) note = "T2 commit conflicts · stale version";
    if (step >= 4) {
      t2Local = 900; // re-read
      note = "T2 retries with fresh read";
    }
    if (step >= 5) {
      t2Local = 800;
      stored = 800;
      note = "retry succeeds · ₹800";
    }
  }

  const expectedOk = stored === 800;
  const maxStep = level === "unsafe" ? 4 : 5;

  return (
    <DemoShell
      title="Lost update · isolation & concurrency"
      controls={
        <>
          <DemoBtn active={level === "unsafe"} onClick={() => {
            setLevel("unsafe");
            setStep(0);
          }}>
            No protection
          </DemoBtn>
          <DemoBtn active={level === "locked"} onClick={() => {
            setLevel("locked");
            setStep(0);
          }}>
            Row lock
          </DemoBtn>
          <DemoBtn active={level === "versioned"} onClick={() => {
            setLevel("versioned");
            setStep(0);
          }}>
            Optimistic
          </DemoBtn>
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_50%_0%,rgba(224,138,138,0.07),transparent_55%)]">
        <svg viewBox="0 0 420 230" className="h-[230px] w-full sm:h-[270px]" aria-hidden>
          <defs>
            <linearGradient id={`${uid}-box`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(232,177,90,0.28)" />
              <stop offset="100%" stopColor="rgba(232,177,90,0.08)" />
            </linearGradient>
          </defs>

          <text x="210" y="22" textAnchor="middle" fill="rgba(185,171,153,0.9)" fontSize="11" fontFamily="ui-monospace,monospace">
            two tabs debit ₹100 from the same balance
          </text>

          {/* DB row */}
          <motion.rect
            x="150"
            y="40"
            width="120"
            height="64"
            rx="14"
            fill={`url(#${uid}-box)`}
            stroke={expectedOk ? "rgba(111,191,154,0.6)" : stored === 900 && step >= 4 ? "rgba(224,138,138,0.7)" : "rgba(232,177,90,0.5)"}
            strokeWidth="1.75"
            animate={{ scale: step === 3 || step === 5 ? 1.04 : 1 }}
            transition={spring}
          />
          <text x="210" y="64" textAnchor="middle" fill="#f4ece1" fontSize="11" fontFamily="ui-monospace,monospace">
            balance row
          </text>
          <motion.text
            key={stored}
            x="210"
            y="86"
            textAnchor="middle"
            fill={expectedOk ? "#6fbf9a" : "#e8b15a"}
            fontSize="16"
            fontFamily="ui-monospace,monospace"
            initial={{ opacity: 0.4 }}
            animate={{ opacity: 1 }}
          >
            ₹{stored}
          </motion.text>

          {/* T1 */}
          <TxnCard x={40} y={130} label="Txn 1" local={t1Local} active={step === 1 || (level !== "unsafe" && step === 2)} />
          {/* T2 */}
          <TxnCard
            x={280}
            y={130}
            label="Txn 2"
            local={t2Local}
            active={
              level === "unsafe"
                ? step === 2 || step === 4
                : level === "locked"
                  ? step === 4 || step === 5
                  : step >= 3
            }
            waiting={level === "locked" && step === 3}
            conflict={level === "versioned" && step === 3}
          />

          <text
            x="210"
            y="214"
            textAnchor="middle"
            fill={expectedOk ? "#6fbf9a" : note.includes("lost") ? "#e08a8a" : "rgba(185,171,153,0.85)"}
            fontSize="11"
            fontFamily="ui-monospace,monospace"
          >
            {step === 0 && "both start · balance ₹1000"}
            {step > 0 && (note || (level === "unsafe" && step < 4 ? "both read ₹1000…" : ""))}
            {level === "unsafe" && step === 1 && "T1 reads ₹1000"}
            {level === "unsafe" && step === 2 && "T2 also reads ₹1000"}
            {level === "unsafe" && step === 3 && "T1 writes ₹900"}
            {level === "locked" && step === 1 && "T1 reads + locks row"}
            {level === "locked" && step === 2 && "T1 writes ₹900 · still locked"}
            {level === "versioned" && step === 1 && "both read ₹1000 · version v1"}
            {level === "versioned" && step === 2 && "T1 commits ₹900 · version v2"}
          </text>
        </svg>
      </div>

      <div className="mt-3 flex justify-center gap-1.5">
        {Array.from({ length: maxStep + 1 }, (_, i) => (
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
          key={`${level}-${step}`}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          {level === "unsafe" &&
            "Classic lost update: both transactions read 1000 and write 900. One ₹100 debit disappears."}
          {level === "locked" &&
            "Pessimistic locking: T1 holds the row; T2 waits, then reads 900 and writes 800. Correct, but locks lengthen wait time."}
          {level === "versioned" &&
            "Optimistic concurrency: T2’s commit fails on stale version, retries with a fresh read, then writes 800 — no long lock."}
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}

function TxnCard({
  x,
  y,
  label,
  local,
  active,
  waiting,
  conflict,
}: {
  x: number;
  y: number;
  label: string;
  local: number;
  active?: boolean;
  waiting?: boolean;
  conflict?: boolean;
}) {
  return (
    <motion.g>
      <motion.rect
        x={x}
        y={y}
        width="100"
        height="56"
        rx="12"
        fill={
          conflict
            ? "rgba(224,138,138,0.12)"
            : waiting
              ? "rgba(232,177,90,0.1)"
              : "rgba(244,236,225,0.04)"
        }
        stroke={
          conflict
            ? "rgba(224,138,138,0.65)"
            : active
              ? "rgba(126,180,212,0.65)"
              : "rgba(244,236,225,0.12)"
        }
        animate={{ scale: active ? 1.03 : 1 }}
        transition={spring}
      />
      <text x={x + 50} y={y + 22} textAnchor="middle" fill="#f4ece1" fontSize="11" fontFamily="ui-monospace,monospace">
        {label}
      </text>
      <text
        x={x + 50}
        y={y + 42}
        textAnchor="middle"
        fill={conflict ? "#e08a8a" : waiting ? "#e8b15a" : "#7eb4d4"}
        fontSize="10"
        fontFamily="ui-monospace,monospace"
      >
        {conflict ? "conflict" : waiting ? "waiting…" : `local ₹${local}`}
      </text>
    </motion.g>
  );
}
