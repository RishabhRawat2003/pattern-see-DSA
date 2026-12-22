"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoShell } from "./DemoShell";
import { Caption, Segmented, Stat, Stats } from "./kit";

type KeyMode = "user" | "random";

const PARTITIONS = 4;
const EVENTS = [
  { user: "u1", n: 1 }, { user: "u2", n: 1 }, { user: "u3", n: 1 }, { user: "u1", n: 2 },
  { user: "u4", n: 1 }, { user: "u2", n: 2 }, { user: "u1", n: 3 }, { user: "u5", n: 1 },
  { user: "u3", n: 2 }, { user: "u2", n: 3 }, { user: "u4", n: 2 }, { user: "u1", n: 4 },
];
const USER_PART: Record<string, number> = { u1: 0, u2: 1, u3: 2, u4: 3, u5: 1 };
const RANDOM_PART = [2, 0, 3, 1, 1, 3, 0, 2, 0, 2, 3, 1];
const COLORS: Record<string, string> = {
  u1: "border-saffron/60 bg-saffron/15 text-saffron",
  u2: "border-sky/60 bg-sky/15 text-sky",
  u3: "border-jade/60 bg-jade/15 text-jade",
  u4: "border-rose-300/60 bg-rose-300/15 text-rose-300",
  u5: "border-paper/40 bg-paper/10 text-paper",
};
const CONSUMER_COLORS = ["text-saffron", "text-sky", "text-jade", "text-rose-300", "text-paper", "text-muted"];

export function KafkaDemo() {
  const reduce = useReducedMotion();
  const [keyMode, setKeyMode] = useState<KeyMode>("user");
  const [consumers, setConsumers] = useState(2);

  const parts: { user: string; n: number }[][] = Array.from({ length: PARTITIONS }, () => []);
  EVENTS.forEach((e, i) => parts[keyMode === "user" ? USER_PART[e.user] : RANDOM_PART[i]].push(e));

  // range assignment: partitions spread across consumers; extras idle
  const owner = (p: number) => p % Math.min(consumers, PARTITIONS);
  const idle = Math.max(0, consumers - PARTITIONS);

  // order check: does any single user's events land in more than one partition?
  const spread = new Set(
    Object.keys(USER_PART).filter(
      (u) => new Set(parts.flatMap((evs, p) => (evs.some((e) => e.user === u) ? [p] : []))).size > 1,
    ),
  );

  return (
    <DemoShell title={`Topic "user-events" · ${PARTITIONS} partitions`}>
      <div className="flex flex-col gap-2.5">
        <Segmented
          label="Message key"
          value={keyMode}
          onChange={setKeyMode}
          options={[
            { value: "user", label: "key = userId" },
            { value: "random", label: "no key (round robin)" },
          ]}
        />
        <Segmented
          label="Consumers in group"
          value={String(consumers) as "1" | "2" | "4" | "6"}
          onChange={(v) => setConsumers(Number(v))}
          options={[
            { value: "1", label: "1" },
            { value: "2", label: "2" },
            { value: "4", label: "4" },
            { value: "6", label: "6" },
          ]}
        />
      </div>

      <ul className="mt-4 grid gap-2">
        {parts.map((evs, p) => (
          <li key={p} className="flex items-center gap-2">
            <span className="w-8 shrink-0 font-mono text-[11px] text-muted">P{p}</span>
            <ol className="flex min-h-9 flex-1 flex-wrap items-center gap-1 rounded-lg border border-[var(--line)] bg-paper/[0.02] px-1.5 py-1">
              {evs.map((e, i) => (
                <motion.li
                  key={`${keyMode}-${e.user}-${e.n}`}
                  initial={reduce ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: reduce ? 0 : i * 0.05 }}
                  className={`rounded border px-1.5 py-0.5 font-mono text-[11px] ${COLORS[e.user]} ${spread.has(e.user) ? "ring-1 ring-rose-300/70" : ""}`}
                >
                  {e.user}#{e.n}
                </motion.li>
              ))}
            </ol>
            <span className={`w-12 shrink-0 text-right font-mono text-[11px] ${CONSUMER_COLORS[owner(p)]}`}>
              → C{owner(p) + 1}
            </span>
          </li>
        ))}
      </ul>
      {idle > 0 ? (
        <p className="mt-2 font-mono text-[11px] text-rose-300">
          {Array.from({ length: idle }, (_, i) => `C${PARTITIONS + i + 1}`).join(", ")} idle — no partition left to read
        </p>
      ) : null}

      <Stats>
        <Stat label="Per-user order" value={spread.size ? `broken for ${spread.size}` : "kept"} tone={spread.size ? "bad" : "good"} />
        <Stat label="Active consumers" value={`${Math.min(consumers, PARTITIONS)} / ${consumers}`} tone={idle ? "warn" : "good"} />
        <Stat label="Max parallelism" value={`${PARTITIONS}`} hint="= partitions" tone="info" />
      </Stats>

      <Caption tone={spread.size ? "bad" : idle ? "warn" : "good"}>
        {spread.size
          ? "Without a key, one user's events land on different partitions, consumed in parallel by different consumers — u1#3 may be processed before u1#2."
          : idle
            ? "Within a consumer group each partition has exactly one reader, so consumers beyond the partition count sit idle. Add partitions to scale further."
            : "Same key → same partition → strict order for each user, while different users are processed in parallel."}
      </Caption>
    </DemoShell>
  );
}
