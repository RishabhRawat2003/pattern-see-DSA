"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useMemo, useState } from "react";
import { DemoShell } from "./DemoShell";
import { Caption, Segmented, Stat, Stats, prand } from "./kit";

type Key = "hash" | "range" | "tenant";
type Rebalance = "mod" | "ring";

const ROWS = 4000;
const DAYS = 30;

type Row = { user: number; day: number; tenant: number };

const DATA: Row[] = Array.from({ length: ROWS }, (_, i) => {
  const r = prand(i + 1);
  // tenant 0 is one huge customer with ~55% of rows
  const tenant = r < 0.55 ? 0 : 1 + Math.floor(prand(i * 7 + 3) * 19);
  return { user: Math.floor(prand(i * 3 + 1) * 900), day: Math.floor(prand(i * 5 + 2) * DAYS), tenant };
});

function shardOf(row: Row, key: Key, n: number) {
  if (key === "hash") return (row.user * 2654435761) % 4294967296 % n;
  if (key === "range") return Math.min(n - 1, Math.floor((row.day / DAYS) * n));
  return row.tenant % n;
}

/** Consistent-hashing style: adding a shard only moves ~1/n of keys. */
function ringShard(user: number, n: number) {
  const h = (user * 2654435761) % 4294967296;
  const arc = (h / 4294967296) * 4;
  const s4 = Math.floor(arc);
  // The 5th node's virtual nodes take the last fifth of every existing arc;
  // all other keys stay where they were.
  return n === 5 && arc - s4 >= 0.8 ? 4 : s4;
}

export function ShardingDemo() {
  const reduce = useReducedMotion();
  const [key, setKey] = useState<Key>("hash");
  const [shards, setShards] = useState<4 | 5>(4);
  const [rebalance, setRebalance] = useState<Rebalance>("mod");

  const sim = useMemo(() => {
    const data = new Array(shards).fill(0);
    const writes = new Array(shards).fill(0);
    for (const r of DATA) {
      const s = shardOf(r, key, shards);
      data[s]++;
      if (r.day === DAYS - 1) writes[s]++;
    }
    // today's write traffic: last day's rows (×20 so bars are visible)
    let moved = 0;
    if (shards === 5) {
      const users = Array.from(new Set(DATA.map((d) => d.user)));
      moved = users.filter((u) =>
        rebalance === "mod"
          ? ((u * 2654435761) % 4294967296) % 4 !== ((u * 2654435761) % 4294967296) % 5
          : ringShard(u, 4) !== ringShard(u, 5),
      ).length / users.length;
    }
    const maxD = Math.max(...data);
    const maxW = Math.max(...writes, 1);
    const totalW = writes.reduce((a, b) => a + b, 0) || 1;
    return { data, writes, moved, maxD, maxW, hottest: Math.max(...writes) / totalW };
  }, [key, shards, rebalance]);

  const skew = sim.maxD / (ROWS / shards);

  return (
    <DemoShell title={`Sharding · 4,000 rows across ${shards} shards`}>
      <div className="flex flex-col gap-2.5">
        <Segmented
          label="Shard key"
          value={key}
          onChange={setKey}
          options={[
            { value: "hash", label: "hash(user_id)" },
            { value: "range", label: "range(created_at)" },
            { value: "tenant", label: "tenant_id" },
          ]}
        />
        <Segmented
          label="Shards"
          value={String(shards) as "4" | "5"}
          onChange={(v) => setShards(Number(v) as 4 | 5)}
          options={[
            { value: "4", label: "4" },
            { value: "5", label: "Add a 5th" },
          ]}
        />
        {shards === 5 && key === "hash" ? (
          <Segmented
            label="Rebalance"
            value={rebalance}
            onChange={setRebalance}
            options={[
              { value: "mod", label: "hash mod N" },
              { value: "ring", label: "Consistent hashing" },
            ]}
          />
        ) : null}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {[
          { title: "Stored rows", vals: sim.data, max: sim.maxD, color: "bg-sky/70" },
          { title: "Today's writes", vals: sim.writes, max: sim.maxW, color: "bg-saffron/80" },
        ].map((g) => (
          <div key={g.title}>
            <p className="font-mono text-[11px] uppercase tracking-wider text-muted">{g.title}</p>
            <div className="mt-2 flex h-28 items-end gap-2" role="img" aria-label={`${g.title} per shard: ${g.vals.join(", ")}`}>
              {g.vals.map((v, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <span className="font-mono text-[10px] text-muted">{v}</span>
                  <motion.span
                    className={`w-full rounded-t ${v === g.max && g.max > 0 && g.vals.filter((x) => x === g.max).length === 1 ? "bg-rose-300/80" : g.color}`}
                    initial={false}
                    animate={{ height: `${(v / Math.max(1, g.max)) * 80}px` }}
                    transition={{ duration: reduce ? 0 : 0.35 }}
                  />
                  <span className="font-mono text-[10px] text-muted">s{i + 1}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Stats>
        <Stat label="Data skew" value={`${skew.toFixed(1)}× avg`} tone={skew > 1.6 ? "bad" : skew > 1.2 ? "warn" : "good"} />
        <Stat label="Hottest shard" value={`${Math.round(sim.hottest * 100)}% of writes`} tone={sim.hottest > 0.5 ? "bad" : sim.hottest > 0.32 ? "warn" : "good"} />
        <Stat
          label="Keys moved"
          value={shards === 5 && key === "hash" ? `${Math.round(sim.moved * 100)}%` : "—"}
          tone={sim.moved > 0.5 ? "bad" : "good"}
          hint={shards === 5 && key === "hash" ? "when adding a shard" : "add a 5th shard"}
        />
      </Stats>

      <Caption>
        {key === "range"
          ? "Range by date keeps data balanced over time, but every write today lands on the newest shard — a hot partition."
          : key === "tenant"
            ? "One enterprise tenant holds over half the rows, so its shard is overloaded. Large tenants need their own shard or a compound key."
            : shards === 5
              ? rebalance === "mod"
                ? "hash mod N spreads load well, but changing N from 4 to 5 remaps most keys — a huge data migration."
                : "With consistent hashing, adding a node only takes over a slice of the key space, so far fewer keys move."
              : "Hashing the user id spreads both data and writes evenly. The trade-off: range queries across users touch every shard."}
      </Caption>
    </DemoShell>
  );
}
