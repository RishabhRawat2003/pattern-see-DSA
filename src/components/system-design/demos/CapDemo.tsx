"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useEffect, useId, useState } from "react";
import { snappy, spring } from "@/components/viz/motion";
import { DemoBtn, DemoShell } from "./DemoShell";
import { useDemoVisible } from "./visibility";

type Choice = "cp" | "ap";

export function CapDemo() {
  const reduce = useReducedMotion();
  const visible = useDemoVisible();
  const uid = useId().replace(/:/g, "");
  const [choice, setChoice] = useState<Choice>("cp");
  const [partitioned, setPartitioned] = useState(true);
  const [playing, setPlaying] = useState(!reduce);
  const [t, setT] = useState(0);
  const [writes, setWrites] = useState({ a: 1, b: 1 });

  useEffect(() => {
    if (!playing || reduce || !visible) return;
    let raf = 0;
    const start = performance.now();
    const loop = (now: number) => {
      setT((now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing, reduce, visible, choice, partitioned]);

  // simulate write attempts
  useEffect(() => {
    if (!playing || reduce || !visible || !partitioned) return;
    const id = window.setInterval(() => {
      setWrites((w) => {
        if (choice === "cp") {
          // only one side accepts; other rejects — stay equal-ish on accepted node
          return { a: w.a + 1, b: w.b };
        }
        // AP: both sides accept divergent writes
        return { a: w.a + 1, b: w.b + (Math.random() > 0.4 ? 1 : 0) };
      });
    }, 1200);
    return () => window.clearInterval(id);
  }, [playing, reduce, visible, choice, partitioned]);

  const divergent = partitioned && choice === "ap" && writes.a !== writes.b;

  return (
    <DemoShell
      title="CAP during a network partition"
      controls={
        <>
          <DemoBtn active={choice === "cp"} onClick={() => {
            setChoice("cp");
            setWrites({ a: 1, b: 1 });
          }}>
            CP
          </DemoBtn>
          <DemoBtn active={choice === "ap"} onClick={() => {
            setChoice("ap");
            setWrites({ a: 1, b: 1 });
          }}>
            AP
          </DemoBtn>
          <DemoBtn
            active={partitioned}
            onClick={() => {
              // toggling the partition starts a fresh run (healing syncs both sides)
              setPartitioned((p) => !p);
              setWrites({ a: 1, b: 1 });
            }}
          >
            {partitioned ? "Partitioned" : "Healed"}
          </DemoBtn>
          <DemoBtn onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</DemoBtn>
        </>
      }
    >
      <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[radial-gradient(ellipse_at_50%_0%,rgba(224,138,138,0.07),transparent_55%)]">
        <svg viewBox="0 0 420 230" className="h-[230px] w-full sm:h-[270px]" aria-hidden>
          <defs>
            <linearGradient id={`${uid}-node`} x1="0" y1="0" x2="0" y2="1">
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
            two replicas · {partitioned ? "cannot talk" : "in sync"}
          </text>

          {/* link between nodes */}
          <motion.line
            x1="150"
            y1="120"
            x2="270"
            y2="120"
            stroke={partitioned ? "rgba(224,138,138,0.55)" : "rgba(111,191,154,0.55)"}
            strokeWidth="2.5"
            strokeDasharray={partitioned ? "6 6" : "0"}
            animate={{ opacity: partitioned ? [0.4, 1, 0.4] : 1 }}
            transition={partitioned ? { duration: 1.2, repeat: Infinity } : { duration: 0.3 }}
          />
          {partitioned ? (
            <motion.text
              x="210"
              y="108"
              textAnchor="middle"
              fill="#e08a8a"
              fontSize="10"
              fontFamily="ui-monospace,monospace"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.2, repeat: Infinity }}
            >
              PARTITION
            </motion.text>
          ) : (
            <text x="210" y="108" textAnchor="middle" fill="#6fbf9a" fontSize="10" fontFamily="ui-monospace,monospace">
              connected
            </text>
          )}

          {/* Node A */}
          <Node
            x={60}
            y={70}
            label="Node A"
            value={writes.a}
            uid={uid}
            status={
              !partitioned
                ? "ok"
                : choice === "cp"
                  ? "accept"
                  : divergent
                    ? "diverge"
                    : "accept"
            }
            detail={
              !partitioned
                ? "serving"
                : choice === "cp"
                  ? "writes ok (leader)"
                  : "accept + queue"
            }
          />

          {/* Node B */}
          <Node
            x={270}
            y={70}
            label="Node B"
            value={writes.b}
            uid={uid}
            status={
              !partitioned
                ? "ok"
                : choice === "cp"
                  ? "reject"
                  : divergent
                    ? "diverge"
                    : "accept"
            }
            detail={
              !partitioned
                ? "serving"
                : choice === "cp"
                  ? "reject writes"
                  : "accept + queue"
            }
          />

          {/* client requests */}
          {partitioned
            ? [0, 1].map((side) => {
                const phase = (t * 0.4 + side * 0.5) % 1;
                const baseX = side === 0 ? 40 : 380;
                const nodeX = side === 0 ? 110 : 320;
                const x = baseX + (nodeX - baseX) * Math.min(1, phase / 0.7);
                const rejected = choice === "cp" && side === 1 && phase > 0.7;
                const y = 200 - phase * 40;
                return (
                  <g key={side}>
                    <circle
                      cx={x}
                      cy={y}
                      r="4"
                      fill={rejected ? "#e08a8a" : "#7eb4d4"}
                      opacity={0.5 + phase * 0.5}
                    />
                    {phase > 0.75 ? (
                      <text
                        x={nodeX}
                        y={78}
                        textAnchor="middle"
                        fill={rejected ? "#e08a8a" : "#6fbf9a"}
                        fontSize="9"
                        fontFamily="ui-monospace,monospace"
                      >
                        {rejected ? "503" : "200"}
                      </text>
                    ) : null}
                  </g>
                );
              })
            : null}

          <text
            x="210"
            y="216"
            textAnchor="middle"
            fill={choice === "cp" ? "#e8b15a" : divergent ? "#e08a8a" : "#6fbf9a"}
            fontSize="11"
            fontFamily="ui-monospace,monospace"
          >
            {choice === "cp" && partitioned && "CP: stay correct — B refuses writes"}
            {choice === "ap" && partitioned && (divergent ? `AP: A=${writes.a} B=${writes.b} — reconcile later` : "AP: both sides accept")}
            {!partitioned && "partition healed — values converge"}
          </text>
        </svg>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat label="Consistency" value={choice === "cp" || !partitioned ? "protected" : "relaxed"} tone={choice === "cp" || !partitioned ? "good" : "warn"} />
        <Stat label="Availability" value={choice === "ap" || !partitioned ? "both sides" : "partial"} tone={choice === "ap" || !partitioned ? "good" : "warn"} />
        <Stat label="Replica A / B" value={`${writes.a} / ${writes.b}`} tone={divergent ? "bad" : "good"} />
      </div>

      <AnimatePresence mode="wait">
        <motion.p
          key={`${choice}-${partitioned}`}
          initial={reduce ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={snappy}
          className="mt-4 text-xs leading-5 text-muted sm:text-sm sm:leading-6"
        >
          {choice === "cp" && partitioned &&
            "Seat booking / payments lean CP: better to error than double-book while replicas can’t agree."}
          {choice === "ap" && partitioned &&
            "Likes and feeds often lean AP: keep responding on both sides, then merge. Users may see temporary disagreement."}
          {!partitioned &&
            "When the link returns, replicas sync. CAP’s hard choice only bites while the partition lasts — and often per operation."}
        </motion.p>
      </AnimatePresence>
    </DemoShell>
  );
}

function Node({
  x,
  y,
  label,
  value,
  uid,
  status,
  detail,
}: {
  x: number;
  y: number;
  label: string;
  value: number;
  uid: string;
  status: "ok" | "accept" | "reject" | "diverge";
  detail: string;
}) {
  const stroke =
    status === "reject"
      ? "rgba(224,138,138,0.7)"
      : status === "diverge"
        ? "rgba(232,177,90,0.75)"
        : "rgba(111,191,154,0.55)";
  return (
    <g>
      <motion.rect
        x={x}
        y={y}
        width="100"
        height="100"
        rx="14"
        fill={`url(#${uid}-node)`}
        stroke={stroke}
        strokeWidth="1.75"
        animate={{ opacity: status === "reject" ? 0.7 : 1 }}
        transition={spring}
      />
      <text x={x + 50} y={y + 28} textAnchor="middle" fill="#f4ece1" fontSize="12" fontFamily="Georgia,serif">
        {label}
      </text>
      <text x={x + 50} y={y + 54} textAnchor="middle" fill="#e8b15a" fontSize="18" fontFamily="ui-monospace,monospace">
        {value}
      </text>
      <text x={x + 50} y={y + 78} textAnchor="middle" fill="rgba(185,171,153,0.9)" fontSize="9" fontFamily="ui-monospace,monospace">
        {detail}
      </text>
    </g>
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
