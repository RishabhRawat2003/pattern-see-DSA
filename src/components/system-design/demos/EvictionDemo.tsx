"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useMemo, useState } from "react";
import { DemoBtn, DemoShell } from "./DemoShell";
import { Caption, Segmented, Stat, Stats, useTicker } from "./kit";

type Policy = "lru" | "lfu" | "fifo";
type Workload = "hot" | "scan";

const CAP = 3;
const WORKLOADS: Record<Workload, string[]> = {
  // A and B are hot; occasional others
  hot: "A B A C A B D A B A E B A F A B".split(" "),
  // A and B hot, then a one-off batch scan of P..U, then hot again
  scan: "A B A B A P Q R S T A B A B A B".split(" "),
};

type Frame = { cache: string[]; hit: boolean; evicted: string | null; key: string };

function run(policy: Policy, seq: string[]): Frame[] {
  const cache: string[] = [];
  const lastUse = new Map<string, number>();
  const freq = new Map<string, number>();
  const frames: Frame[] = [];
  seq.forEach((k, t) => {
    freq.set(k, (freq.get(k) ?? 0) + 1);
    const hit = cache.includes(k);
    let evicted: string | null = null;
    if (!hit) {
      if (cache.length >= CAP) {
        let victim = cache[0];
        if (policy === "lru") victim = [...cache].sort((a, b) => lastUse.get(a)! - lastUse.get(b)!)[0];
        if (policy === "lfu")
          victim = [...cache].sort(
            (a, b) => freq.get(a)! - freq.get(b)! || lastUse.get(a)! - lastUse.get(b)!,
          )[0];
        cache.splice(cache.indexOf(victim), 1);
        evicted = victim;
      }
      cache.push(k);
    }
    lastUse.set(k, t);
    frames.push({ cache: [...cache], hit, evicted, key: k });
  });
  return frames;
}

export function EvictionDemo() {
  const reduce = useReducedMotion();
  const [policy, setPolicy] = useState<Policy>("lru");
  const [work, setWork] = useState<Workload>("scan");
  const [pos, setPos] = useState(-1);
  const [playing, setPlaying] = useState(false);

  const seq = WORKLOADS[work];
  const frames = useMemo(() => run(policy, seq), [policy, seq]);
  const all = useMemo(
    () =>
      (["lru", "lfu", "fifo"] as Policy[]).map((p) => ({
        p,
        hits: run(p, seq).filter((f) => f.hit).length,
      })),
    [seq],
  );

  useTicker(playing, reduce ? 150 : 520, () =>
    setPos((p) => {
      if (p >= seq.length - 1) {
        setPlaying(false);
        return p;
      }
      return p + 1;
    }),
  );

  const best = all.reduce((a, b) => (b.hits > a.hits ? b : a));
  const cur = pos >= 0 ? frames[pos] : null;
  const hits = frames.slice(0, pos + 1).filter((f) => f.hit).length;
  const reset = () => {
    setPos(-1);
    setPlaying(false);
  };
  const done = pos >= seq.length - 1;

  return (
    <DemoShell
      title={`Eviction · cache holds ${CAP} keys`}
      controls={
        <>
          <DemoBtn
            primary
            onClick={() => {
              setPos(-1);
              setPlaying(true);
            }}
          >
            Play
          </DemoBtn>
          <DemoBtn
            onClick={() => {
              setPlaying(false);
              setPos((p) => Math.min(seq.length - 1, p + 1));
            }}
          >
            Step
          </DemoBtn>
          <DemoBtn onClick={reset}>Reset</DemoBtn>
        </>
      }
    >
      <div className="flex flex-col gap-2.5">
        <Segmented
          label="Workload"
          value={work}
          onChange={(w) => {
            setWork(w);
            reset();
          }}
          options={[
            { value: "hot", label: "Hot keys" },
            { value: "scan", label: "Hot + one-off scan" },
          ]}
        />
        <Segmented
          label="Policy"
          value={policy}
          onChange={(p) => {
            setPolicy(p);
            reset();
          }}
          options={[
            { value: "lru", label: "LRU" },
            { value: "lfu", label: "LFU" },
            { value: "fifo", label: "FIFO" },
          ]}
        />
      </div>

      <ol className="mt-4 flex flex-wrap gap-1" aria-label="Access sequence">
        {seq.map((k, i) => {
          const f = frames[i];
          const seen = i <= pos;
          return (
            <li
              key={i}
              className={`grid h-7 w-7 place-items-center rounded font-mono text-[12px] ${
                i === pos ? "ring-2 ring-saffron" : ""
              } ${
                seen
                  ? f.hit
                    ? "bg-jade/20 text-jade"
                    : "bg-rose-300/15 text-rose-300"
                  : "bg-paper/[0.04] text-muted"
              }`}
            >
              {k}
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex items-center gap-3">
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Cache</span>
        <div className="flex gap-2">
          {Array.from({ length: CAP }, (_, i) => {
            const k = cur?.cache[i];
            return (
              <motion.span
                key={`${i}-${k ?? "empty"}`}
                initial={reduce ? false : { scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`grid h-11 w-11 place-items-center rounded-lg border font-mono text-sm ${
                  k ? (k === cur?.key ? "border-saffron bg-saffron/10 text-saffron" : "border-[var(--line)] text-paper") : "border-dashed border-[var(--line)] text-muted"
                }`}
              >
                {k ?? "·"}
              </motion.span>
            );
          })}
        </div>
        {cur?.evicted ? (
          <span className="font-mono text-[12px] text-rose-300">evicted {cur.evicted}</span>
        ) : null}
      </div>

      <Stats>
        <Stat label="Hits so far" value={`${hits} / ${pos + 1}`} tone={hits / Math.max(1, pos + 1) > 0.5 ? "good" : "warn"} />
        <Stat
          label={`${policy.toUpperCase()} full run`}
          value={`${Math.round((all.find((a) => a.p === policy)!.hits / seq.length) * 100)}% hits`}
          tone={all.find((a) => a.p === policy)!.hits === best.hits ? "good" : "warn"}
        />
        <Stat label="Best here" value={best.p.toUpperCase()} tone="info" />
      </Stats>

      <Caption tone={done ? "info" : undefined}>
        {`Final hit ratios — ${all.map((a) => `${a.p.toUpperCase()} ${Math.round((a.hits / seq.length) * 100)}%`).join(" · ")}. `}
        {work === "scan"
          ? "A one-off scan pushes hot keys A and B out of an LRU cache. LFU remembers that A and B are used constantly and evicts the scan keys instead."
          : "With a steady hot set, LRU and LFU both keep A and B. FIFO evicts by insertion order, so it throws hot keys out too."}
      </Caption>
    </DemoShell>
  );
}
