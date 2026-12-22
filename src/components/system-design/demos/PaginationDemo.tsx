"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoShell } from "./DemoShell";
import { Caption, Code, Segmented, Stat, Stats } from "./kit";

type Mode = "offset" | "cursor";
const SIZE = 4;
const BASE = Array.from({ length: 12 }, (_, i) => 40 - i); // newest first: 40..29

export function PaginationDemo() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("offset");
  const [insert, setInsert] = useState(true);

  const page1 = BASE.slice(0, SIZE);
  // between page 1 and page 2 a new job (41) is posted at the top
  const afterInsert = insert ? [41, ...BASE] : BASE;
  const lastSeen = page1[page1.length - 1];
  const page2 =
    mode === "offset"
      ? afterInsert.slice(SIZE, SIZE * 2)
      : afterInsert.filter((id) => id < lastSeen).slice(0, SIZE);
  const dupes = page2.filter((id) => page1.includes(id));

  const query =
    mode === "offset"
      ? `SELECT * FROM jobs\nORDER BY created_at DESC, id DESC\nLIMIT ${SIZE} OFFSET ${SIZE};`
      : `SELECT * FROM jobs\nWHERE (created_at, id) < ($cursor_ts, ${lastSeen})\nORDER BY created_at DESC, id DESC\nLIMIT ${SIZE};`;

  return (
    <DemoShell title="Pagination · a job is posted while you scroll">
      <div className="flex flex-col gap-2.5">
        <Segmented
          label="Strategy"
          value={mode}
          onChange={setMode}
          options={[
            { value: "offset", label: "Offset / limit" },
            { value: "cursor", label: "Cursor" },
          ]}
        />
        <button
          type="button"
          role="switch"
          aria-checked={insert}
          onClick={() => setInsert((v) => !v)}
          className={`inline-flex min-h-9 w-fit cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs transition-colors ${
            insert ? "border-saffron/50 bg-saffron/10 text-saffron" : "border-[var(--line)] text-muted hover:text-paper"
          }`}
        >
          <span aria-hidden className={`h-2 w-2 rounded-full ${insert ? "bg-saffron" : "bg-paper/25"}`} />
          New job #41 posted between page loads
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {[
          { title: "Page 1", ids: page1 },
          { title: "Page 2", ids: page2 },
        ].map((pg) => (
          <div key={pg.title} className="min-w-0">
            <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-muted">{pg.title}</p>
            <ol className="space-y-1.5">
              {pg.ids.map((id, i) => {
                const dup = pg.title === "Page 2" && dupes.includes(id);
                return (
                  <motion.li
                    key={`${pg.title}-${mode}-${insert}-${id}`}
                    initial={reduce ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: reduce ? 0 : i * 0.05 }}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[13px] ${
                      dup ? "border-rose-300/50 bg-rose-300/10 text-rose-300" : "border-[var(--line)] bg-paper/[0.02] text-paper/85"
                    }`}
                  >
                    <span>Job #{id}</span>
                    <span className="font-mono text-[11px]">{dup ? "duplicate" : ""}</span>
                  </motion.li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>

      <Code className="mt-4">{query}</Code>

      <Stats>
        <Stat label="Duplicates" value={dupes.length} tone={dupes.length ? "bad" : "good"} />
        <Stat
          label="Rows read for page 1000"
          value={mode === "offset" ? `${(999 * SIZE + SIZE).toLocaleString("en-US")}` : `${SIZE}`}
          tone={mode === "offset" ? "warn" : "good"}
          hint={mode === "offset" ? "DB skips 3,996 rows first" : "index seek to the cursor"}
        />
        <Stat label="Next link" value={mode === "offset" ? "?offset=8" : "?cursor=eyJpZCI6Mzd9"} tone="info" />
      </Stats>

      <Caption tone={dupes.length ? "bad" : "good"}>
        {mode === "offset"
          ? insert
            ? `The new job pushed everything down one slot, so OFFSET ${SIZE} starts at job #${page2[0]} — which the user already saw.`
            : "With no writes, offset works. Under concurrent inserts or deletes it repeats or skips rows."
          : `The cursor says “continue after job #${lastSeen}”, so the new job cannot shift page 2. It needs a stable sort with a tie-breaker (created_at, id) and an index on it.`}
      </Caption>
    </DemoShell>
  );
}
