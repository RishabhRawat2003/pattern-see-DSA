"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useMemo, useState } from "react";
import { DemoShell } from "./DemoShell";
import { Caption, Segmented, Stat, Stats } from "./kit";

type KeyBy = "ip" | "user" | "both";
const LIMIT = 5;
const OFFICE = "198.51.100.4";
const ATTACKER = "203.0.113.9";

type Req = { ip: string; user: string; who: "colleague" | "attacker" | "owner" };

const REQS: Req[] = [
  { ip: OFFICE, user: "bob", who: "colleague" },
  { ip: ATTACKER, user: "alice", who: "attacker" },
  { ip: OFFICE, user: "carol", who: "colleague" },
  { ip: ATTACKER, user: "alice", who: "attacker" },
  { ip: ATTACKER, user: "alice", who: "attacker" },
  { ip: OFFICE, user: "dan", who: "colleague" },
  { ip: ATTACKER, user: "alice", who: "attacker" },
  { ip: OFFICE, user: "erin", who: "colleague" },
  { ip: ATTACKER, user: "alice", who: "attacker" },
  { ip: ATTACKER, user: "alice", who: "attacker" },
  { ip: OFFICE, user: "frank", who: "colleague" },
  { ip: ATTACKER, user: "alice", who: "attacker" },
  { ip: OFFICE, user: "alice", who: "owner" },
];

const keyOf = (r: Req, k: KeyBy) =>
  k === "ip" ? `ip:${r.ip}` : k === "user" ? `user:${r.user}` : `ip:${r.ip}|user:${r.user}`;

export function RateLimitBasicsDemo() {
  const reduce = useReducedMotion();
  const [keyBy, setKeyBy] = useState<KeyBy>("ip");

  const rows = useMemo(() => {
    const counts = new Map<string, number>();
    return REQS.map((r) => {
      const key = keyOf(r, keyBy);
      const n = (counts.get(key) ?? 0) + 1;
      counts.set(key, n);
      return { ...r, key, n, ok: n <= LIMIT };
    });
  }, [keyBy]);

  const legitBlocked = rows.filter((r) => r.who !== "attacker" && !r.ok).length;
  const attackAllowed = rows.filter((r) => r.who === "attacker" && r.ok).length;

  return (
    <DemoShell title="Login rate limit · 5 attempts per minute">
      <Segmented
        label="Limit key"
        value={keyBy}
        onChange={setKeyBy}
        options={[
          { value: "ip", label: "IP" },
          { value: "user", label: "Username" },
          { value: "both", label: "IP + username" },
        ]}
      />

      <div className="viz-scroll mt-3">
        <table className="w-full min-w-[30rem] text-left text-[12px]">
          <caption className="sr-only">Login attempts and rate-limit decisions</caption>
          <thead className="font-mono text-[11px] text-muted">
            <tr>
              <th className="py-1.5 pr-2 font-normal">#</th>
              <th className="py-1.5 pr-2 font-normal">Who</th>
              <th className="py-1.5 pr-2 font-normal">Counter key</th>
              <th className="py-1.5 pr-2 font-normal">Count</th>
              <th className="py-1.5 font-normal">Result</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {rows.map((r, i) => (
              <motion.tr
                key={`${keyBy}-${i}`}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: reduce ? 0 : i * 0.04 }}
              >
                <td className="py-1.5 pr-2 font-mono text-muted">{i + 1}</td>
                <td className="py-1.5 pr-2">
                  <span className={r.who === "attacker" ? "text-rose-300" : r.who === "owner" ? "text-sky" : "text-paper/85"}>
                    {r.who === "attacker" ? `attacker → ${r.user}` : r.who === "owner" ? "alice (real)" : r.user}
                  </span>
                </td>
                <td className="max-w-[12rem] truncate py-1.5 pr-2 font-mono text-paper/70">{r.key}</td>
                <td className="py-1.5 pr-2 font-mono text-paper/70">{r.n}/{LIMIT}</td>
                <td className={`py-1.5 font-mono ${r.ok ? "text-jade" : "text-rose-300"}`}>
                  {r.ok ? "200" : "429 · Retry-After: 60"}
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>

      <Stats>
        <Stat label="Real users blocked" value={legitBlocked} tone={legitBlocked ? "bad" : "good"} />
        <Stat label="Guesses allowed" value={`${attackAllowed}/${rows.filter((r) => r.who === "attacker").length}`} tone={attackAllowed > LIMIT ? "bad" : "warn"} />
        <Stat label="Burst vs sustained" value="20/s · 1000/h" tone="info" hint="use two limits on real APIs" />
      </Stats>

      <Caption tone={legitBlocked ? "bad" : "good"}>
        {keyBy === "ip"
          ? "The whole office shares one NAT IP, so the real alice is blocked because five colleagues already used the office's budget. The key decides who shares a budget."
          : keyBy === "user"
            ? "The attacker is stopped, but they have also locked the real alice out of her account — a denial-of-service on her."
            : "Each IP + username pair has its own budget: colleagues are unaffected, the attacker is capped at 5 guesses, and the real alice still gets in."}
      </Caption>
    </DemoShell>
  );
}
