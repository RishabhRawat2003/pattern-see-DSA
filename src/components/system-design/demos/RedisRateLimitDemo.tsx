"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useMemo, useState } from "react";
import { DemoBtn, DemoShell } from "./DemoShell";
import { Caption, Code, Segmented, Stat, Stats, useTicker } from "./kit";

type Mode = "local" | "getset" | "atomic";
const LIMIT = 5;
const INSTANCES = 3;
const REQUESTS = 9;

type Row = { i: number; inst: number; read: string; ok: boolean };

/** 9 requests arrive in 3 simultaneous waves, one per instance. */
function simulate(mode: Mode) {
  const rows: Row[] = [];
  const local = [0, 0, 0];
  let shared = 0;
  for (let wave = 0; wave < REQUESTS / INSTANCES; wave++) {
    const snapshot = shared;
    for (let inst = 0; inst < INSTANCES; inst++) {
      const i = wave * INSTANCES + inst;
      if (mode === "local") {
        local[inst]++;
        rows.push({ i, inst, read: `local=${local[inst]}`, ok: local[inst] <= LIMIT });
      } else if (mode === "getset") {
        // every instance in the wave read the same value before anyone wrote
        const ok = snapshot < LIMIT;
        rows.push({ i, inst, read: `GET → ${snapshot}`, ok });
        if (ok) shared = snapshot + 1; // last write wins
      } else {
        shared++;
        rows.push({ i, inst, read: `INCR → ${shared}`, ok: shared <= LIMIT });
      }
    }
  }
  const counter = mode === "local" ? local.join(" / ") : String(shared);
  return { rows, counter };
}

const CODE: Record<Mode, string> = {
  local: "// each instance\nconst hits = memory.get(key) ?? 0\nif (hits >= 5) return res.status(429)\nmemory.set(key, hits + 1)",
  getset: "const hits = Number(await redis.get(key))  // ① read\nif (hits >= 5) return res.status(429)\nawait redis.set(key, hits + 1, 'EX', 60)    // ② write\n// another instance can run ① between ① and ②",
  atomic: "-- Lua: runs atomically inside Redis\nlocal n = redis.call('INCR', KEYS[1])\nif n == 1 then redis.call('EXPIRE', KEYS[1], 60) end\nreturn n   -- allow if n <= 5",
};

const POLICY = [
  { ep: "GET /jobs", policy: "Fail open", why: "Cheap read; blocking everyone is worse than a short unlimited window." },
  { ep: "POST /login", policy: "Fail closed", why: "Unlimited guesses enable credential stuffing." },
  { ep: "POST /export", policy: "Fail closed", why: "Expensive; a flood could take down the database." },
];

export function RedisRateLimitDemo() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("getset");
  const [shown, setShown] = useState(reduce ? REQUESTS : 0);
  const sim = useMemo(() => simulate(mode), [mode]);
  const running = shown < REQUESTS;

  useTicker(running && !reduce, 260, () => setShown((s) => Math.min(REQUESTS, s + 1)));

  const fire = (m: Mode = mode) => {
    setMode(m);
    setShown(reduce ? REQUESTS : 0);
  };
  const visible = sim.rows.slice(0, shown);
  const allowed = visible.filter((r) => r.ok).length;

  return (
    <DemoShell
      title={`Distributed limit · ${LIMIT}/min across ${INSTANCES} instances`}
      controls={<DemoBtn primary onClick={() => fire()}>Fire {REQUESTS} requests</DemoBtn>}
    >
      <Segmented
        label="Counter"
        value={mode}
        onChange={(m) => fire(m)}
        options={[
          { value: "local", label: "In-memory per instance" },
          { value: "getset", label: "Redis GET then SET" },
          { value: "atomic", label: "Redis INCR / Lua" },
        ]}
      />

      <Code className="mt-3">{CODE[mode]}</Code>

      <div className="mt-3 grid grid-cols-3 gap-2" aria-label="Requests by instance">
        {Array.from({ length: INSTANCES }, (_, inst) => (
          <div key={inst} className="rounded-lg border border-[var(--line)] bg-paper/[0.02] p-2">
            <p className="font-mono text-[11px] text-muted">api-{inst + 1}</p>
            <ul className="mt-1.5 space-y-1">
              <AnimatePresence initial={false}>
                {visible
                  .filter((r) => r.inst === inst)
                  .map((r) => (
                    <motion.li
                      key={`${mode}-${r.i}`}
                      initial={reduce ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex items-center justify-between gap-1 rounded px-1.5 py-1 font-mono text-[11px] ${
                        r.ok ? "bg-jade/10 text-jade" : "bg-rose-300/10 text-rose-300"
                      }`}
                    >
                      <span className="truncate">{r.read}</span>
                      <span>{r.ok ? "200" : "429"}</span>
                    </motion.li>
                  ))}
              </AnimatePresence>
            </ul>
          </div>
        ))}
      </div>

      <Stats>
        <Stat label="Allowed" value={`${allowed}/${shown}`} tone={allowed > LIMIT ? "bad" : "good"} hint={`limit is ${LIMIT}`} />
        <Stat label="Counter value" value={running ? "…" : sim.counter} tone={mode === "atomic" ? "good" : "warn"} />
        <Stat label="Lost updates" value={mode === "getset" && !running ? REQUESTS - Number(sim.counter) : 0} tone={mode === "getset" && !running ? "bad" : "good"} />
      </Stats>

      <Caption tone={running ? undefined : allowed > LIMIT ? "bad" : "good"}>
        {running
          ? "Requests arrive in waves of three — one per instance, at the same moment."
          : mode === "local"
            ? "Each instance counts on its own, so the client actually gets 3 × 5 = 15 per minute."
            : mode === "getset"
              ? "All three instances read the same value before any of them wrote. Every request passes and the counter undercounts — a classic race."
              : "INCR is atomic, so every request gets a unique count. Exactly 5 pass, wherever they land."}
      </Caption>

      <div className="viz-scroll mt-4">
        <table className="w-full min-w-[26rem] text-left text-[12px]">
          <caption className="mb-1.5 text-left font-mono text-[11px] uppercase tracking-wider text-muted">
            If Redis is unavailable
          </caption>
          <tbody className="divide-y divide-[var(--line)]">
            {POLICY.map((p) => (
              <tr key={p.ep}>
                <td className="py-1.5 pr-3 font-mono text-paper/85">{p.ep}</td>
                <td className={`py-1.5 pr-3 font-mono ${p.policy === "Fail open" ? "text-jade" : "text-rose-300"}`}>
                  {p.policy}
                </td>
                <td className="py-1.5 text-muted">{p.why}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DemoShell>
  );
}
