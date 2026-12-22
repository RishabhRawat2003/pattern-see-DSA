"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoBtn, DemoShell } from "./DemoShell";
import { Caption, Code, Segmented, Stat, Stats, useTicker } from "./kit";

type Mode = "seq" | "btree";
type Query = "email" | "status";

const ROWS = [
  ["arjun", "open"], ["zoya", "open"], ["meera", "closed"], ["dev", "open"],
  ["kabir", "open"], ["ishaan", "open"], ["tara", "open"], ["neha", "open"],
  ["rohan", "closed"], ["aisha", "open"], ["vikram", "open"], ["leela", "open"],
  ["omar", "closed"], ["priya", "open"], ["sam", "open"], ["fatima", "closed"],
] as const;
const TARGET = 7; // neha
const PATH = ["root · a–z", "branch · k–p", "leaf · ne–no", "row #8"];

export function IndexScanDemo() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("seq");
  const [query, setQuery] = useState<Query>("email");
  const [pos, setPos] = useState(-1);
  const [playing, setPlaying] = useState(false);

  // Low-selectivity predicate: the planner ignores the index and scans.
  const effective: Mode = query === "status" ? "seq" : mode;
  const total = effective === "seq" ? ROWS.length : PATH.length;
  const done = pos >= total - 1;

  useTicker(playing, reduce ? 120 : effective === "seq" ? 220 : 520, () =>
    setPos((p) => {
      if (p >= total - 1) {
        setPlaying(false);
        return p;
      }
      return p + 1;
    }),
  );

  const run = () => {
    setPos(-1);
    setPlaying(true);
  };
  const reset = () => {
    setPos(-1);
    setPlaying(false);
  };
  const matches = (i: number) =>
    query === "email" ? i === TARGET : ROWS[i][1] === "open";

  const sql =
    query === "email"
      ? "SELECT * FROM users WHERE email = 'neha@x.dev';"
      : "SELECT * FROM jobs WHERE status = 'open';";
  const plan =
    effective === "seq"
      ? query === "status" && mode === "btree"
        ? "Seq Scan on jobs  (rows=12 of 16)\n  Filter: status = 'open'\n-- index ignored: 75% of rows match, scanning is cheaper"
        : "Seq Scan on users  (rows=1 of 16)\n  Filter: email = 'neha@x.dev'\n  Rows Removed by Filter: 15"
      : "Index Scan using users_email_idx on users\n  Index Cond: email = 'neha@x.dev'  (pages read: 4)";

  return (
    <DemoShell
      title="Index scan vs sequential scan"
      controls={
        <>
          <DemoBtn primary onClick={run}>Run query</DemoBtn>
          <DemoBtn onClick={reset}>Reset</DemoBtn>
        </>
      }
    >
      <div className="flex flex-col gap-2.5">
        <Segmented
          label="Query"
          value={query}
          onChange={(q) => {
            setQuery(q);
            reset();
          }}
          options={[
            { value: "email", label: "email = (unique)" },
            { value: "status", label: "status = 'open'" },
          ]}
        />
        <Segmented
          label="Index"
          value={mode}
          onChange={(m) => {
            setMode(m);
            reset();
          }}
          options={[
            { value: "seq", label: "None" },
            { value: "btree", label: "B-tree" },
          ]}
        />
      </div>

      <Code className="mt-3">{sql}</Code>

      {effective === "btree" ? (
        <ol className="mt-4 flex flex-wrap items-center gap-2" aria-label="B-tree path">
          {PATH.map((p, i) => {
            const on = i <= pos;
            return (
              <li key={p} className="flex items-center gap-2">
                <motion.span
                  animate={{ scale: i === pos && !reduce ? 1.06 : 1 }}
                  className={`rounded-lg border px-3 py-2 font-mono text-[12px] ${
                    on
                      ? i === PATH.length - 1
                        ? "border-jade bg-jade/15 text-jade"
                        : "border-saffron/60 bg-saffron/10 text-saffron"
                      : "border-[var(--line)] text-muted"
                  }`}
                >
                  {p}
                </motion.span>
                {i < PATH.length - 1 ? <span aria-hidden className="text-muted">→</span> : null}
              </li>
            );
          })}
        </ol>
      ) : (
        <ol className="mt-4 grid grid-cols-4 gap-1.5" aria-label="Table rows">
          {ROWS.map(([name, status], i) => {
            const scanned = i <= pos;
            const hit = scanned && matches(i);
            return (
              <li
                key={name}
                className={`rounded-md border px-2 py-1.5 font-mono text-[11px] transition-colors ${
                  hit
                    ? "border-jade/60 bg-jade/15 text-jade"
                    : i === pos
                      ? "border-saffron bg-saffron/15 text-saffron"
                      : scanned
                        ? "border-[var(--line)] bg-paper/[0.04] text-muted/70"
                        : "border-[var(--line)] text-paper/75"
                }`}
              >
                {query === "email" ? name : `${name.slice(0, 5)}·${status}`}
              </li>
            );
          })}
        </ol>
      )}

      <Code className="mt-4">{plan}</Code>

      <Stats>
        <Stat
          label="Reads here"
          value={`${Math.max(0, pos + 1)} ${effective === "seq" ? "rows" : "pages"}`}
          tone={effective === "seq" && query === "email" ? "warn" : "good"}
        />
        <Stat
          label="At 10M rows"
          value={effective === "seq" ? "10,000,000 rows" : "~4 pages"}
          tone={effective === "seq" && query === "email" ? "bad" : "good"}
        />
        <Stat label="Write cost" value={mode === "btree" ? "+1 index update" : "table only"} tone={mode === "btree" ? "warn" : "good"} />
      </Stats>

      <Caption tone={done ? (effective === "seq" && query === "email" ? "bad" : "good") : undefined}>
        {query === "status"
          ? "Most rows are open, so reading the whole table sequentially is cheaper than thousands of random index lookups. Low-selectivity columns rarely deserve their own index."
          : effective === "seq"
            ? "Without an index the database must check every row — and keep going after a match, because it cannot know there are no more."
            : "The B-tree keeps emails sorted, so the lookup descends a few levels straight to the row. Depth grows logarithmically with table size."}
      </Caption>
    </DemoShell>
  );
}
