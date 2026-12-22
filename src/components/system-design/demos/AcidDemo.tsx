"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";

type Outcome = "commit" | "rollback";

const START = { a: 1000, b: 400 };
const AMOUNT = 500;

export function AcidDemo() {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const [outcome, setOutcome] = useState<Outcome>("commit");
  const [playing, setPlaying] = useState(!reduce);
  const [step, setStep] = useState(0);

  // 0 idle, 1 begin, 2 debit A, 3 credit B (or fail), 4 commit/rollback done
  useEffect(() => {
    if (!playing || reduce) return;
    const holds = [1100, 1300, 1400, 1600, 2200];
    const id = window.setTimeout(() => setStep((s) => (s >= 4 ? 0 : s + 1)), holds[step]);
    return () => window.clearTimeout(id);
  }, [playing, reduce, step, outcome]);

  const failAtCredit = outcome === "rollback" && step >= 3;
  const a =
    step < 2
      ? START.a
      : step === 4 && outcome === "rollback"
        ? START.a
        : START.a - AMOUNT;
  const b =
    step < 3 || failAtCredit
      ? START.b
      : step === 4 && outcome === "rollback"
        ? START.b
        : START.b + AMOUNT;

  const inTxn = step >= 1 && step < 4;
  const done = step === 4;

  return (
    <DemoShell
      title="ACID · money transfer"
      controls={
        <>
          <DemoBtn active={outcome === "commit"} onClick={() => {
            setOutcome("commit");
            setStep(0);
          }}>
            Commit
          </DemoBtn>
          <DemoBtn active={outcome === "rollback"} onClick={() => {
            setOutcome("rollback");
            setStep(0);
          }}>
            Rollback
          </DemoBtn>
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_50%_0%,rgba(232,177,90,0.08),transparent_55%)]">
        <svg viewBox="0 0 420 230" className="h-[230px] w-full sm:h-[270px]" aria-hidden>
          <defs>
            <linearGradient id={`${uid}-box`} x1="0" y1="0" x2="0" y2="1">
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
            transfer ₹{AMOUNT} · A → B
          </text>

          <Account
            x={50}
            y={55}
            name="Account A"
            balance={a}
            uid={uid}
            highlight={step === 2}
            ghost={inTxn && step >= 2 && outcome === "rollback"}
          />
          <Account
            x={270}
            y={55}
            name="Account B"
            balance={b}
            uid={uid}
            highlight={step === 3 && outcome === "commit"}
            error={step === 3 && outcome === "rollback"}
            ghost={false}
          />

          {/* txn badge */}
          <motion.rect
            x="155"
            y="70"
            width="110"
            height="70"
            rx="14"
            fill={
              done
                ? outcome === "commit"
                  ? "rgba(111,191,154,0.12)"
                  : "rgba(224,138,138,0.12)"
                : inTxn
                  ? "rgba(232,177,90,0.12)"
                  : "rgba(244,236,225,0.04)"
            }
            stroke={
              done
                ? outcome === "commit"
                  ? "rgba(111,191,154,0.55)"
                  : "rgba(224,138,138,0.55)"
                : "rgba(232,177,90,0.45)"
            }
            animate={{ opacity: 1 }}
          />
          <text x="210" y="98" textAnchor="middle" fill="#f4ece1" fontSize="11" fontFamily="ui-monospace,monospace">
            {step === 0 && "idle"}
            {step === 1 && "BEGIN"}
            {step === 2 && "debit A"}
            {step === 3 && (outcome === "commit" ? "credit B" : "credit FAIL")}
            {step === 4 && (outcome === "commit" ? "COMMIT" : "ROLLBACK")}
          </text>
          <text
            x="210"
            y="118"
            textAnchor="middle"
            fill={done ? (outcome === "commit" ? "#6fbf9a" : "#e08a8a") : "#e8b15a"}
            fontSize="10"
            fontFamily="ui-monospace,monospace"
          >
            {inTxn ? "open txn" : done ? (outcome === "commit" ? "durable" : "all undone") : "ready"}
          </text>

          {/* money particle */}
          {step === 2 || (step === 3 && outcome === "commit") ? (
            <motion.circle
              key={step}
              r="6"
              fill="#e8b15a"
              filter={`url(#${uid}-glow)`}
              initial={{ cx: step === 2 ? 110 : 210, cy: 100, opacity: 1 }}
              animate={{
                cx: step === 2 ? 210 : 320,
                cy: 100,
                opacity: [1, 0.4],
              }}
              transition={{ duration: 0.9 }}
            />
          ) : null}

          {/* ACID letters */}
          {(["A", "C", "I", "D"] as const).map((letter, i) => {
            const active =
              (letter === "A" && step >= 2) ||
              (letter === "C" && step >= 1) ||
              (letter === "I" && inTxn) ||
              (letter === "D" && done && outcome === "commit");
            return (
              <g key={letter}>
                <motion.circle
                  cx={90 + i * 80}
                  cy="185"
                  r="14"
                  fill={active ? "rgba(232,177,90,0.2)" : "rgba(244,236,225,0.05)"}
                  stroke={active ? "rgba(232,177,90,0.7)" : "rgba(244,236,225,0.15)"}
                  animate={{ scale: active ? 1.08 : 1 }}
                  transition={spring}
                />
                <text
                  x={90 + i * 80}
                  y="189"
                  textAnchor="middle"
                  fill={active ? "#e8b15a" : "rgba(185,171,153,0.55)"}
                  fontSize="12"
                  fontFamily="ui-monospace,monospace"
                >
                  {letter}
                </text>
              </g>
            );
          })}

          <text x="210" y="218" textAnchor="middle" fill="rgba(185,171,153,0.8)" fontSize="10" fontFamily="ui-monospace,monospace">
            Atomic · Consistent · Isolated · Durable
          </text>
        </svg>
      </div>

      <div className="mt-3 flex justify-center gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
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
          key={`${outcome}-${step}`}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          {step === 0 && "Both accounts start valid. We will move ₹500 inside one transaction."}
          {step === 1 && "BEGIN — isolation starts; other txns see a consistent snapshot based on the level."}
          {step === 2 && "Debit A (−₹500). Alone this would break conservation — atomicity says we are not done yet."}
          {step === 3 &&
            outcome === "commit" &&
            "Credit B (+₹500). Constraints still hold: money conserved."}
          {step === 3 &&
            outcome === "rollback" &&
            "Credit fails. Atomicity forbids leaving only the debit applied."}
          {step === 4 &&
            outcome === "commit" &&
            "COMMIT — durable write. Crash after this still shows the new balances."}
          {step === 4 &&
            outcome === "rollback" &&
            "ROLLBACK — A and B return to the start. All-or-nothing."}
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}

function Account({
  x,
  y,
  name,
  balance,
  uid,
  highlight,
  error,
  ghost,
}: {
  x: number;
  y: number;
  name: string;
  balance: number;
  uid: string;
  highlight?: boolean;
  error?: boolean;
  ghost?: boolean;
}) {
  return (
    <motion.g>
      <motion.rect
        x={x}
        y={y}
        width="100"
        height="90"
        rx="14"
        fill={`url(#${uid}-box)`}
        stroke={
          error
            ? "rgba(224,138,138,0.75)"
            : highlight
              ? "rgba(111,191,154,0.7)"
              : "rgba(232,177,90,0.45)"
        }
        strokeWidth={highlight || error ? 2 : 1.5}
        animate={{ scale: highlight ? 1.04 : 1, opacity: ghost ? 0.85 : 1 }}
        transition={spring}
      />
      <text x={x + 50} y={y + 28} textAnchor="middle" fill="#f4ece1" fontSize="11" fontFamily="Georgia,serif">
        {name}
      </text>
      <motion.text
        key={balance}
        x={x + 50}
        y={y + 58}
        textAnchor="middle"
        fill={error ? "#e08a8a" : "#e8b15a"}
        fontSize="16"
        fontFamily="ui-monospace,monospace"
        initial={{ opacity: 0.4, y: y + 62 }}
        animate={{ opacity: 1, y: y + 58 }}
      >
        ₹{balance}
      </motion.text>
      {error ? (
        <text x={x + 50} y={y + 78} textAnchor="middle" fill="#e08a8a" fontSize="9" fontFamily="ui-monospace,monospace">
          write error
        </text>
      ) : null}
    </motion.g>
  );
}
