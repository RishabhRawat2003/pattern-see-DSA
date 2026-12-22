"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";

type Mode = "acid-only" | "base";

export function BaseDemo() {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const [mode, setMode] = useState<Mode>("base");
  const [playing, setPlaying] = useState(!reduce);
  const [step, setStep] = useState(0);

  // 0 place order, 1 order committed, 2 search/email pending, 3 async done
  useEffect(() => {
    if (!playing || reduce) return;
    const max = mode === "acid-only" ? 2 : 3;
    const holds = [1200, 1500, 1800, 2200];
    const id = window.setTimeout(() => setStep((s) => (s >= max ? 0 : s + 1)), holds[step]);
    return () => window.clearTimeout(id);
  }, [playing, reduce, step, mode]);

  const orderDone = step >= 1;
  const searchDone = mode === "acid-only" ? step >= 2 : step >= 3;
  const emailDone = mode === "acid-only" ? step >= 2 : step >= 3;
  const pending = mode === "base" && step === 2;

  return (
    <DemoShell
      title="ACID core · BASE side effects"
      controls={
        <>
          <DemoBtn active={mode === "acid-only"} onClick={() => {
            setMode("acid-only");
            setStep(0);
          }}>
            All sync
          </DemoBtn>
          <DemoBtn active={mode === "base"} onClick={() => {
            setMode("base");
            setStep(0);
          }}>
            BASE async
          </DemoBtn>
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_40%_0%,rgba(111,191,154,0.07),transparent_55%)]">
        <svg viewBox="0 0 420 230" className="h-[230px] w-full sm:h-[270px]" aria-hidden>
          <defs>
            <linearGradient id={`${uid}-ok`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgba(111,191,154,0.25)" />
              <stop offset="100%" stopColor="rgba(111,191,154,0.06)" />
            </linearGradient>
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
            checkout flow
          </text>

          {/* API */}
          <rect x="30" y="70" width="70" height="50" rx="12" fill={`url(#${uid}-box)`} stroke="rgba(232,177,90,0.5)" />
          <text x="65" y="100" textAnchor="middle" fill="#f4ece1" fontSize="11" fontFamily="ui-monospace,monospace">
            API
          </text>

          {/* Order DB - ACID */}
          <Service
            x={130}
            y={55}
            title="Orders DB"
            subtitle={orderDone ? "COMMITTED" : "—"}
            done={orderDone}
            pending={false}
            uid={uid}
            acid
          />

          {/* Search */}
          <Service
            x={250}
            y={40}
            title="Search index"
            subtitle={searchDone ? "indexed" : pending || (mode === "acid-only" && step >= 1) ? "processing…" : "—"}
            done={searchDone}
            pending={pending || (mode === "acid-only" && step === 1)}
            uid={uid}
            slow={mode === "acid-only" && step === 1}
          />

          {/* Email */}
          <Service
            x={250}
            y={115}
            title="Email"
            subtitle={emailDone ? "sent" : pending || (mode === "acid-only" && step >= 1) ? "queued…" : "—"}
            done={emailDone}
            pending={pending || (mode === "acid-only" && step === 1)}
            uid={uid}
            slow={mode === "acid-only" && step === 1}
          />

          {/* arrows */}
          <line x1="100" y1="95" x2="130" y2="95" stroke="rgba(126,180,212,0.45)" strokeWidth="2" />
          <motion.line
            x1="230"
            y1="85"
            x2="250"
            y2="70"
            stroke={mode === "base" ? "rgba(232,177,90,0.45)" : "rgba(126,180,212,0.45)"}
            strokeWidth="1.5"
            strokeDasharray={mode === "base" ? "5 4" : "0"}
          />
          <motion.line
            x1="230"
            y1="105"
            x2="250"
            y2="140"
            stroke={mode === "base" ? "rgba(232,177,90,0.45)" : "rgba(126,180,212,0.45)"}
            strokeWidth="1.5"
            strokeDasharray={mode === "base" ? "5 4" : "0"}
          />

          {/* user UI card */}
          <rect x="110" y="175" width="200" height="36" rx="10" fill="rgba(244,236,225,0.04)" stroke="rgba(244,236,225,0.12)" />
          <text
            x="210"
            y="197"
            textAnchor="middle"
            fill={pending ? "#e8b15a" : orderDone && searchDone ? "#6fbf9a" : "#f4ece1"}
            fontSize="11"
            fontFamily="ui-monospace,monospace"
          >
            {step === 0 && "Place order…"}
            {mode === "acid-only" && step === 1 && "Waiting on search + email…"}
            {mode === "acid-only" && step >= 2 && "Order confirmed"}
            {mode === "base" && step === 1 && "Order confirmed ✓"}
            {mode === "base" && step === 2 && "Order confirmed · indexing…"}
            {mode === "base" && step >= 3 && "Order confirmed · all caught up"}
          </text>

          {mode === "base" && pending ? (
            <motion.circle
              cx="300"
              cy="78"
              r="4"
              fill="#e8b15a"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 0.9, repeat: Infinity }}
              filter={`url(#${uid}-glow)`}
            />
          ) : null}
        </svg>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Order (ACID)" value={orderDone ? "durable" : "pending"} tone={orderDone ? "good" : "warn"} />
        <Stat label="Search" value={searchDone ? "ready" : pending ? "soft state" : "idle"} tone={searchDone ? "good" : "warn"} />
        <Stat label="User blocked?" value={mode === "acid-only" && step === 1 ? "yes" : "no"} tone={mode === "acid-only" && step === 1 ? "bad" : "good"} />
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={`${mode}-${step}`}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          {mode === "acid-only" &&
            "Doing search + email inside the request (or one giant distributed txn) makes checkout wait on soft dependencies — fragile and slow."}
          {mode === "base" &&
            "Commit the order with ACID. Push search and email async (BASE). Show “processing” so temporary inconsistency is honest UX."}
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}

function Service({
  x,
  y,
  title,
  subtitle,
  done,
  pending,
  uid,
  acid,
  slow,
}: {
  x: number;
  y: number;
  title: string;
  subtitle: string;
  done: boolean;
  pending: boolean;
  uid: string;
  acid?: boolean;
  slow?: boolean;
}) {
  return (
    <motion.g>
      <motion.rect
        x={x}
        y={y}
        width="120"
        height="56"
        rx="12"
        fill={done ? `url(#${uid}-ok)` : `url(#${uid}-box)`}
        stroke={
          done
            ? "rgba(111,191,154,0.55)"
            : pending
              ? "rgba(232,177,90,0.65)"
              : "rgba(232,177,90,0.4)"
        }
        animate={{ scale: slow ? [1, 1.02, 1] : 1 }}
        transition={slow ? { duration: 0.8, repeat: Infinity } : spring}
      />
      <text x={x + 60} y={y + 22} textAnchor="middle" fill="#f4ece1" fontSize="11" fontFamily="ui-monospace,monospace">
        {title}
        {acid ? " ★" : ""}
      </text>
      <text
        x={x + 60}
        y={y + 42}
        textAnchor="middle"
        fill={done ? "#6fbf9a" : pending ? "#e8b15a" : "rgba(185,171,153,0.7)"}
        fontSize="10"
        fontFamily="ui-monospace,monospace"
      >
        {subtitle}
      </text>
    </motion.g>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "good" | "warn" | "bad";
}) {
  const color =
    tone === "bad" ? "text-rose-300" : tone === "warn" ? "text-saffron" : "text-jade";
  return (
    <div className="rounded-xl border border-[var(--line)] bg-paper/[0.03] px-3 py-2.5">
      <p className="font-mono text-[10px] uppercase tracking-wider text-muted">{label}</p>
      <motion.p
        key={value}
        initial={{ opacity: 0.4, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        className={`mt-1 font-mono text-sm ${color}`}
      >
        {value}
      </motion.p>
    </div>
  );
}
