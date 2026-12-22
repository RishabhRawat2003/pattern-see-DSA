"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoShell } from "./DemoShell";
import { Caption, Chip, Code, type Tone, useTicker } from "./kit";

const STAGES = ["TLS", "Auth", "Rate limit", "Route", "Transform", "Service"] as const;

type Scenario = {
  id: string;
  label: string;
  req: string;
  stopAt: number; // index of stage that rejects; STAGES.length - 1 = reaches service
  status: string;
  tone: Tone;
  why: string;
};

const SCENARIOS: Scenario[] = [
  {
    id: "ok",
    label: "Valid request",
    req: "GET /v1/jobs/42\nAuthorization: Bearer eyJ…(valid)",
    stopAt: 5,
    status: "200 OK",
    tone: "good",
    why: "Every policy passes. The gateway routes /v1/jobs/* to the jobs service and adds X-User-Id so the service does not re-parse the token.",
  },
  {
    id: "notoken",
    label: "No token",
    req: "GET /v1/jobs/42",
    stopAt: 1,
    status: "401 Unauthorized",
    tone: "bad",
    why: "Rejected at the edge. The jobs service never spends CPU on an anonymous request.",
  },
  {
    id: "limit",
    label: "Over the limit",
    req: "GET /v1/search?q=react\nAuthorization: Bearer eyJ…\n(121st call this minute)",
    stopAt: 2,
    status: "429 Too Many Requests",
    tone: "warn",
    why: "The key's plan allows 120 requests per minute. The gateway replies with Retry-After: 18.",
  },
  {
    id: "noroute",
    label: "Unknown route",
    req: "GET /v1/admin/export\nAuthorization: Bearer eyJ…",
    stopAt: 3,
    status: "404 Not Found",
    tone: "warn",
    why: "No route is published for this path, so internal-only endpoints stay unreachable from the internet.",
  },
  {
    id: "legacy",
    label: "v0 client",
    req: "GET /v0/job?id=42\nAuthorization: Bearer eyJ…",
    stopAt: 5,
    status: "200 OK",
    tone: "info",
    why: "The gateway rewrites the old path and reshapes the response for legacy mobile apps, so the service only implements v1.",
  },
];

export function GatewayDemo() {
  const reduce = useReducedMotion();
  const [sc, setSc] = useState<Scenario>(SCENARIOS[0]);
  const [stage, setStage] = useState(reduce ? SCENARIOS[0].stopAt : -1);
  const [running, setRunning] = useState(!reduce);

  useTicker(running, 380, () =>
    setStage((s) => {
      if (s >= sc.stopAt) {
        setRunning(false);
        return s;
      }
      return s + 1;
    }),
  );

  const run = (next: Scenario) => {
    setSc(next);
    if (reduce) {
      setStage(next.stopAt);
      setRunning(false);
    } else {
      setStage(-1);
      setRunning(true);
    }
  };
  const finished = stage >= sc.stopAt;
  const rejected = sc.stopAt < STAGES.length - 1;

  return (
    <DemoShell title="API gateway · policy pipeline">
      <div role="group" aria-label="Request scenario" className="flex flex-wrap gap-1.5">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={sc.id === s.id}
            onClick={() => run(s)}
            className={`min-h-9 cursor-pointer rounded-lg border px-3 text-xs transition-colors ${
              sc.id === s.id ? "border-saffron/60 bg-saffron/10 text-paper" : "border-[var(--line)] text-muted hover:text-paper"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <Code className="mt-3">{sc.req}</Code>

      <ol className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6" aria-label="Gateway stages">
        {STAGES.map((name, i) => {
          const passed = stage > i || (finished && i === sc.stopAt && !rejected);
          const stopped = finished && rejected && i === sc.stopAt;
          const active = stage === i && !finished;
          const skipped = finished && i > sc.stopAt;
          const cls = stopped
            ? "border-rose-300/60 bg-rose-300/10 text-rose-300"
            : passed
              ? "border-jade/50 bg-jade/10 text-jade"
              : active
                ? "border-saffron bg-saffron/15 text-saffron"
                : "border-[var(--line)] text-muted";
          return (
            <motion.li
              key={name}
              animate={{ opacity: skipped ? 0.35 : 1, scale: active && !reduce ? 1.04 : 1 }}
              className={`rounded-lg border px-2 py-2 text-center text-[12px] ${cls}`}
            >
              <span className="block font-mono text-[10px] opacity-70">{i + 1}</span>
              {name}
              <span className="sr-only">{stopped ? " — rejected here" : passed ? " — passed" : ""}</span>
            </motion.li>
          );
        })}
      </ol>

      <div className="mt-4 flex items-center gap-2" aria-live="polite">
        {finished ? <Chip tone={sc.tone}>{sc.status}</Chip> : <span className="font-mono text-xs text-muted">processing…</span>}
      </div>
      {finished ? <Caption>{sc.why}</Caption> : <Caption>&nbsp;</Caption>}
    </DemoShell>
  );
}
