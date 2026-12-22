"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoShell } from "./DemoShell";
import { Caption, Chip, Code, type Tone } from "./kit";

type Call = {
  id: string;
  method: string;
  path: string;
  body?: string;
  status: string;
  tone: Tone;
  res: string;
  why: string;
};

const CALLS: Call[] = [
  {
    id: "list",
    method: "GET",
    path: "/jobs?status=open&sort=-createdAt&limit=2",
    status: "200 OK",
    tone: "good",
    res: '{\n  "data": [{ "id": 43, "title": "SRE" }, { "id": 42, "title": "Backend" }],\n  "nextCursor": "eyJpZCI6NDJ9"\n}',
    why: "Filter, sort and page size are query params on the collection. The response carries a cursor for the next page.",
  },
  {
    id: "get",
    method: "GET",
    path: "/jobs/42",
    status: "200 OK",
    tone: "good",
    res: '{ "id": 42, "title": "Backend", "status": "open" }',
    why: "One resource, addressed by its ID. Nouns in the URL, the verb is the HTTP method.",
  },
  {
    id: "create",
    method: "POST",
    path: "/jobs",
    body: '{ "title": "Data Engineer" }',
    status: "201 Created",
    tone: "good",
    res: 'Location: /jobs/44\n\n{ "id": 44, "title": "Data Engineer" }',
    why: "201 plus a Location header tells the client where the new resource lives.",
  },
  {
    id: "invalid",
    method: "POST",
    path: "/jobs",
    body: '{ "title": "" }',
    status: "422 Unprocessable",
    tone: "warn",
    res: '{\n  "error": {\n    "code": "VALIDATION_FAILED",\n    "message": "Request body is invalid",\n    "fields": { "title": "must not be empty" }\n  }\n}',
    why: "Validation errors use one consistent error shape with a machine-readable code and per-field details.",
  },
  {
    id: "missing",
    method: "GET",
    path: "/jobs/999",
    status: "404 Not Found",
    tone: "warn",
    res: '{ "error": { "code": "JOB_NOT_FOUND", "message": "Job 999 does not exist" } }',
    why: "Same error format as every other failure, so clients need one error handler.",
  },
  {
    id: "unauth",
    method: "DELETE",
    path: "/jobs/42",
    status: "401 Unauthorized",
    tone: "bad",
    res: '{ "error": { "code": "UNAUTHENTICATED", "message": "Missing bearer token" } }',
    why: "Authentication failed: the server does not know who you are.",
  },
  {
    id: "forbidden",
    method: "DELETE",
    path: "/jobs/42  (as a candidate)",
    status: "403 Forbidden",
    tone: "bad",
    res: '{ "error": { "code": "FORBIDDEN", "message": "Only the job owner can delete it" } }',
    why: "Authorization failed: the server knows who you are, but you may not do this. A separate check from authentication.",
  },
  {
    id: "delete",
    method: "DELETE",
    path: "/jobs/42  (as the owner)",
    status: "204 No Content",
    tone: "good",
    res: "(empty body)",
    why: "Success with nothing to return. Repeating it leaves the job deleted — DELETE is idempotent.",
  },
];

export function RestDemo() {
  const reduce = useReducedMotion();
  const [id, setId] = useState("list");
  const call = CALLS.find((c) => c.id === id) ?? CALLS[0];

  return (
    <DemoShell title="REST · jobs API explorer">
      <div className="grid gap-4 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <ul className="space-y-1.5" aria-label="Requests">
          {CALLS.map((c) => {
            const on = c.id === id;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setId(c.id)}
                  className={`flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                    on
                      ? "border-saffron/50 bg-saffron/[0.08]"
                      : "border-[var(--line)] hover:border-paper/20"
                  }`}
                >
                  <span className="w-14 shrink-0 font-mono text-[11px] text-saffron">{c.method}</span>
                  <span className="min-w-0 truncate font-mono text-[12px] text-paper/85">{c.path}</span>
                </button>
              </li>
            );
          })}
        </ul>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={call.id}
            initial={reduce ? false : { opacity: 0, x: 8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="min-w-0"
          >
            <Code>
              {`${call.method} ${call.path.replace(/\s+\(.*\)$/, "")}${call.body ? `\nContent-Type: application/json\n\n${call.body}` : ""}`}
            </Code>
            <div className="my-2 flex items-center gap-2">
              <span aria-hidden className="text-muted">↓</span>
              <Chip tone={call.tone}>{call.status}</Chip>
            </div>
            <Code>{call.res}</Code>
          </motion.div>
        </AnimatePresence>
      </div>
      <Caption>{call.why}</Caption>
    </DemoShell>
  );
}
