"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoBtn, DemoShell } from "./DemoShell";
import { Caption, Chip, Code, Segmented } from "./kit";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type Proto = "http" | "https" | "h3";

const METHODS: Record<
  Method,
  { safe: boolean; idem: boolean; req: string; status: string; res: string; note: string }
> = {
  GET: {
    safe: true,
    idem: true,
    req: "GET /jobs/42 HTTP/1.1\nHost: api.patternsee.dev\nAccept: application/json\nIf-None-Match: \"v7\"",
    status: "200 OK",
    res: 'Content-Type: application/json\nCache-Control: max-age=60\nETag: "v7"\n\n{ "id": 42, "title": "Backend Engineer" }',
    note: "Safe and idempotent: reads only, so proxies may cache it and clients may retry freely.",
  },
  POST: {
    safe: false,
    idem: false,
    req: 'POST /jobs HTTP/1.1\nContent-Type: application/json\n\n{ "title": "Backend Engineer" }',
    status: "201 Created",
    res: 'Location: /jobs/43\n\n{ "id": 43, "title": "Backend Engineer" }',
    note: "Neither safe nor idempotent: retrying after a timeout may create job 44 too. Use an idempotency key.",
  },
  PUT: {
    safe: false,
    idem: true,
    req: 'PUT /jobs/42 HTTP/1.1\nContent-Type: application/json\n\n{ "title": "Senior Backend Engineer", "status": "open" }',
    status: "200 OK",
    res: '{ "id": 42, "title": "Senior Backend Engineer", "status": "open" }',
    note: "Idempotent: replaces the whole resource, so sending it twice leaves the same final state.",
  },
  PATCH: {
    safe: false,
    idem: false,
    req: 'PATCH /jobs/42 HTTP/1.1\nContent-Type: application/json\n\n{ "views": { "$inc": 1 } }',
    status: "200 OK",
    res: '{ "id": 42, "views": 128 }',
    note: "Not idempotent by default: an increment applied twice counts twice. A PATCH that sets fields can be idempotent.",
  },
  DELETE: {
    safe: false,
    idem: true,
    req: "DELETE /jobs/42 HTTP/1.1",
    status: "204 No Content",
    res: "(empty body)",
    note: "Idempotent: the first call deletes; repeats leave it deleted (they may return 404, but state is unchanged).",
  },
};

const RTT = 60;
const PHASES: Record<Proto, { label: string; rtts: number; tone: string }[]> = {
  http: [
    { label: "TCP handshake", rtts: 1, tone: "bg-sky/70" },
    { label: "Request → response", rtts: 1, tone: "bg-jade/70" },
  ],
  https: [
    { label: "TCP handshake", rtts: 1, tone: "bg-sky/70" },
    { label: "TLS 1.3 handshake + cert check", rtts: 1, tone: "bg-saffron/70" },
    { label: "Request → response", rtts: 1, tone: "bg-jade/70" },
  ],
  h3: [
    { label: "QUIC + TLS (combined)", rtts: 1, tone: "bg-saffron/70" },
    { label: "Request → response", rtts: 1, tone: "bg-jade/70" },
  ],
};

export function HttpDemo() {
  const reduce = useReducedMotion();
  const [method, setMethod] = useState<Method>("GET");
  const [proto, setProto] = useState<Proto>("https");
  const m = METHODS[method];
  const phases = PHASES[proto];
  const total = phases.reduce((a, p) => a + p.rtts, 0) * RTT;
  const scale = 4 * RTT;

  return (
    <DemoShell
      title="HTTP · methods, status and handshakes"
      controls={
        <>
          {(Object.keys(METHODS) as Method[]).map((k) => (
            <DemoBtn key={k} active={method === k} onClick={() => setMethod(k)}>
              {k}
            </DemoBtn>
          ))}
        </>
      }
    >
      <div className="flex flex-wrap gap-1.5">
        <Chip tone={m.safe ? "good" : "neutral"}>{m.safe ? "safe" : "not safe"}</Chip>
        <Chip tone={m.idem ? "good" : "bad"}>{m.idem ? "idempotent" : "not idempotent"}</Chip>
        <Chip tone="info">{m.status}</Chip>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0">
          <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-muted">Request</p>
          <Code>{m.req}</Code>
        </div>
        <div className="min-w-0">
          <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-muted">
            Response · HTTP/1.1 {m.status}
          </p>
          <Code>{m.res}</Code>
        </div>
      </div>
      <Caption>{m.note}</Caption>

      <div className="mt-5 border-t border-[var(--line)] pt-4">
        <Segmented
          label="Connection"
          value={proto}
          onChange={setProto}
          options={[
            { value: "http", label: "HTTP" },
            { value: "https", label: "HTTPS" },
            { value: "h3", label: "HTTP/3" },
          ]}
        />
        <ol className="mt-3 space-y-2" aria-label={`Round trips at ${RTT}ms RTT`}>
          {phases.map((p, i) => {
            const before = phases.slice(0, i).reduce((a, q) => a + q.rtts, 0) * RTT;
            return (
              <li key={`${proto}-${p.label}`} className="grid grid-cols-[9.5rem_1fr] items-center gap-3 text-xs sm:grid-cols-[12rem_1fr]">
                <span className="truncate text-paper/80">{p.label}</span>
                <span className="relative h-5 rounded bg-paper/[0.05]">
                  <motion.span
                    className={`absolute inset-y-0 rounded ${p.tone}`}
                    style={{ left: `${(before / scale) * 100}%` }}
                    initial={reduce ? false : { width: 0 }}
                    animate={{ width: `${((p.rtts * RTT) / scale) * 100}%` }}
                    transition={{ duration: 0.35, delay: reduce ? 0 : i * 0.25 }}
                  />
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 font-mono text-xs text-muted">
          First byte after ≈ <span className="text-paper">{total} ms</span> at {RTT} ms round-trip
          time{proto === "https" ? " · TLS adds one RTT and encrypts everything after it" : proto === "h3" ? " · QUIC merges transport and TLS setup" : " · plaintext: anyone on the path can read it"}.
        </p>
      </div>
    </DemoShell>
  );
}
