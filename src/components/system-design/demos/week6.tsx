"use client";

import type { ReactNode } from "react";
import { ArchDemo } from "./engines/ArchDemo";
import { CompareDemo } from "./engines/CompareDemo";
import { EstimatorDemo } from "./engines/EstimatorDemo";
import { FlowDemo } from "./engines/FlowDemo";
import { StateMachineDemo } from "./engines/StateMachineDemo";

export const week6Demos: Record<string, () => ReactNode> = {
  // ── Day 1 ───────────────────────────────────────────────
  "distributed-tx-problem": () => (
    <FlowDemo
      config={{
        title: "Checkout across three services",
        actors: [
          { id: "order", label: "order svc" },
          { id: "pay", label: "payment" },
          { id: "inv", label: "inventory" },
        ],
        scenarioLabel: "Failure",
        scenarios: [
          {
            id: "timeout",
            label: "Inventory times out",
            steps: [
              { from: "order", to: "order", label: "INSERT order (own DB)", note: "Committed locally.", tone: "good" },
              { from: "order", to: "pay", label: "charge $40", note: "Payment commits in its own database.", tone: "good" },
              { from: "order", to: "inv", label: "reserve 1 × SKU-9", note: "The request is sent…" },
              { from: "inv", to: "order", label: "(no response, 5s)", note: "Did it reserve and the reply got lost, or did it never run?", lost: true, tone: "bad" },
            ],
            outcome: { tone: "bad", text: "two commits and one unknown. There is no ROLLBACK across three databases." },
            stats: [{ label: "Order", value: "saved" }, { label: "Payment", value: "charged" }, { label: "Stock", value: "unknown", tone: "bad" }],
          },
          {
            id: "fail",
            label: "Payment declined",
            steps: [
              { from: "order", to: "order", label: "INSERT order", note: "Committed locally.", tone: "good" },
              { from: "order", to: "inv", label: "reserve stock", note: "Inventory commits the reservation.", tone: "good" },
              { from: "order", to: "pay", label: "charge $40", note: "Card declined.", tone: "bad" },
            ],
            outcome: { tone: "warn", text: "stock is held for an order that will never be paid, unless something releases it." },
            stats: [{ label: "Stuck reservation", value: "yes", tone: "bad" }],
          },
        ],
      }}
    />
  ),
  "two-phase-commit": () => (
    <FlowDemo
      config={{
        title: "Two-phase commit · transfer between two banks",
        actors: [
          { id: "coord", label: "coordinator" },
          { id: "a", label: "bank A" },
          { id: "b", label: "bank B" },
        ],
        scenarioLabel: "Run",
        scenarios: [
          {
            id: "ok",
            label: "Happy path",
            steps: [
              { from: "coord", to: "a", label: "PREPARE debit 100", note: "Phase 1: can you commit?" },
              { from: "coord", to: "b", label: "PREPARE credit 100", note: "Each participant writes to its log and locks rows." },
              { from: "a", to: "coord", label: "YES", note: "Promises it can commit.", tone: "good" },
              { from: "b", to: "coord", label: "YES", note: "Promises it can commit.", tone: "good" },
              { from: "coord", to: "a", label: "COMMIT", note: "Phase 2: decision is final.", tone: "good" },
              { from: "coord", to: "b", label: "COMMIT", note: "Locks released.", tone: "good" },
            ],
            outcome: { tone: "good", text: "atomic across both, at the cost of 2 round trips with locks held." },
            stats: [{ label: "Round trips", value: "2" }, { label: "Locks held", value: "whole protocol", tone: "warn" }],
          },
          {
            id: "crash",
            label: "Coordinator crashes",
            steps: [
              { from: "coord", to: "a", label: "PREPARE", note: "Phase 1." },
              { from: "coord", to: "b", label: "PREPARE", note: "Phase 1." },
              { from: "a", to: "coord", label: "YES (locks held)", note: "A is now prepared and must wait for the decision.", tone: "warn" },
              { from: "b", to: "coord", label: "YES (locks held)", note: "B too.", tone: "warn" },
              { from: "coord", to: "coord", label: "crash", note: "Coordinator dies before sending the decision.", tone: "bad" },
              { from: "a", to: "a", label: "blocked…", note: "A cannot commit (maybe B said no) or abort (maybe it was committed). Rows stay locked.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "participants are blocked until the coordinator recovers — 2PC trades availability for atomicity." },
            stats: [{ label: "Accounts locked", value: "until recovery", tone: "bad" }],
          },
        ],
      }}
    />
  ),
  "saga-pattern": () => (
    <FlowDemo
      config={{
        title: "Checkout saga (orchestrated)",
        actors: [
          { id: "orch", label: "saga", sub: "orchestrator" },
          { id: "order", label: "orders" },
          { id: "pay", label: "payments" },
          { id: "inv", label: "inventory" },
        ],
        scenarioLabel: "Run",
        scenarios: [
          {
            id: "ok",
            label: "All succeed",
            steps: [
              { from: "orch", to: "order", label: "CreateOrder (pending)", note: "Local transaction 1. Saga state saved.", tone: "good" },
              { from: "orch", to: "pay", label: "ChargePayment", note: "Local transaction 2.", tone: "good" },
              { from: "orch", to: "inv", label: "ReserveStock", note: "Local transaction 3.", tone: "good" },
              { from: "orch", to: "order", label: "ApproveOrder", note: "Order becomes confirmed.", tone: "good" },
            ],
            outcome: { tone: "good", text: "four local commits, no distributed locks." },
            stats: [{ label: "Final state", value: "confirmed", tone: "good" }],
          },
          {
            id: "comp",
            label: "Stock fails → compensate",
            steps: [
              { from: "orch", to: "order", label: "CreateOrder (pending)", note: "Step 1 done.", tone: "good" },
              { from: "orch", to: "pay", label: "ChargePayment", note: "Step 2 done.", tone: "good" },
              { from: "orch", to: "inv", label: "ReserveStock", note: "Out of stock.", tone: "bad" },
              { from: "orch", to: "pay", label: "RefundPayment", note: "Compensation for step 2 — a business action, idempotent by saga id.", tone: "warn" },
              { from: "orch", to: "order", label: "CancelOrder", note: "Compensation for step 1. User sees “cancelled: out of stock”.", tone: "warn" },
            ],
            outcome: { tone: "good", text: "the system is consistent again; the customer briefly saw a pending order and a refund." },
            stats: [{ label: "Final state", value: "cancelled + refunded", tone: "good" }, { label: "Intermediate states visible", value: "yes", tone: "warn" }],
          },
        ],
      }}
    />
  ),

  // ── Day 2 ───────────────────────────────────────────────
  "resilience-timeouts": () => (
    <EstimatorDemo
      config={{
        title: "Retry amplification across layers",
        inputs: [
          { id: "layers", label: "Layers that retry", min: 1, max: 5, step: 1, value: 3 },
          { id: "attempts", label: "Attempts per layer", min: 1, max: 5, step: 1, value: 3 },
          { id: "rps", label: "Incoming requests / s", min: 10, max: 2000, step: 10, value: 200 },
        ],
        compute: (v) => {
          const mult = Math.pow(v.attempts, v.layers);
          const budgeted = 1 + 0.1 * (v.layers > 0 ? 1 : 0);
          return {
            outputs: [
              { label: "Calls to bottom service per request", value: `${mult}×`, tone: mult > 9 ? "bad" : mult > 3 ? "warn" : "good", hint: `${v.attempts}^${v.layers}` },
              { label: "Load when it fails", value: `${(v.rps * mult).toLocaleString("en-US")}/s`, tone: mult > 9 ? "bad" : "warn" },
              { label: "With a 10% retry budget", value: `${Math.round(v.rps * budgeted).toLocaleString("en-US")}/s`, tone: "good" },
            ],
            note:
              mult > 9
                ? "When the bottom service struggles, every layer retries and multiplies the load — the retry storm keeps it down. Retry at one layer only, or cap retries with a budget."
                : "Keep retries at a single layer (usually closest to the caller) and propagate the remaining deadline downstream.",
            tone: mult > 9 ? "bad" : undefined,
          };
        },
      }}
    />
  ),
  "circuit-breaker": () => (
    <StateMachineDemo
      config={{
        title: "Circuit breaker around the recommendations service",
        initial: "closed",
        height: 200,
        states: [
          { id: "closed", label: "closed", x: 70, y: 100, note: "Calls pass through. Failures are counted over a sliding window.", tone: "good" },
          { id: "open", label: "open", x: 330, y: 100, note: "Calls fail fast (~0ms) and return the fallback: page renders without recommendations.", tone: "bad" },
          { id: "half", label: "half-open", x: 200, y: 40, note: "Cooldown over. A few trial calls are let through to test recovery.", tone: "warn" },
        ],
        events: [
          { id: "ok", label: "Call succeeds", from: ["closed"], to: "closed", note: "Healthy; counters stay low." },
          { id: "trip", label: "Error rate > 50%", from: ["closed"], to: "open", note: "Breaker trips: stop hammering a failing dependency." },
          { id: "cool", label: "30s cooldown", from: ["open"], to: "half" },
          { id: "probeok", label: "Trial calls succeed", from: ["half"], to: "closed", note: "Recovered: traffic flows again." },
          { id: "probefail", label: "Trial call fails", from: ["half"], to: "open", note: "Still broken: back to open for another cooldown." },
        ],
      }}
    />
  ),
  bulkheads: () => (
    <CompareDemo
      config={{
        title: "PDF service hangs · what happens to login?",
        optionLabel: "Design",
        metrics: [
          { label: "Login availability" },
          { label: "PDF availability" },
          { label: "Blast radius", invert: true },
        ],
        options: [
          {
            id: "shared",
            label: "Shared pool (50)",
            scores: [0, 0, 100],
            values: ["0% — threads exhausted", "0%", "whole API"],
            code: "pool[50]: PDF PDF PDF PDF … PDF   (all 50 stuck waiting)\nlogin request → waits for a free thread → timeout",
            bad: ["One slow dependency consumes every thread"],
            verdict: "A cascading failure: an optional feature takes down the critical path.",
            tone: "bad",
          },
          {
            id: "bulk",
            label: "Bulkheads",
            scores: [100, 0, 25],
            values: ["100%", "0% (isolated)", "PDF only"],
            code: "pool.login[30]: free\npool.pdf[10]:   PDF PDF … PDF (full → reject fast)\npool.search[10]: free",
            good: ["Failure contained to its compartment", "Each pool sized for its dependency"],
            bad: ["Idle capacity can't be borrowed"],
            verdict: "Like a ship's compartments: one floods, the ship floats.",
            tone: "good",
          },
          {
            id: "shed",
            label: "Bulkheads + shedding",
            scores: [100, 40, 20],
            values: ["100%", "degraded (queued)", "PDF only"],
            code: "if (pdfPool.full) return 503 'Report queued, we will email you'\nif (cpu > 85%) reject priority=low",
            good: ["Core features protected", "Clear degraded behaviour for users"],
            verdict: "Add load shedding and degraded modes so the failing feature still gives a useful answer.",
            tone: "good",
          },
        ],
      }}
    />
  ),

  // ── Day 3 ───────────────────────────────────────────────
  "service-discovery": () => (
    <FlowDemo
      config={{
        title: "orders → payments: finding a healthy instance",
        actors: [
          { id: "orders", label: "orders" },
          { id: "reg", label: "registry", sub: "Consul / DNS" },
          { id: "lb", label: "LB / Service" },
          { id: "pay", label: "payments", sub: "3 pods" },
        ],
        scenarioLabel: "Pattern",
        scenarios: [
          {
            id: "client",
            label: "Client-side",
            steps: [
              { from: "pay", to: "reg", label: "register + health checks", note: "Instances register; failing ones are removed." },
              { from: "orders", to: "reg", label: "lookup payments", note: "Client asks for the current healthy list." },
              { from: "reg", to: "orders", label: "[10.0.1.4, 10.0.1.7]", note: "Client caches the list." },
              { from: "orders", to: "pay", label: "POST /charge → 10.0.1.7", note: "Client picks one (round robin / least loaded).", tone: "good" },
            ],
            outcome: { tone: "info", text: "no extra hop, but every client language needs discovery logic." },
            stats: [{ label: "Extra hop", value: "no", tone: "good" }, { label: "Client complexity", value: "high", tone: "warn" }],
          },
          {
            id: "server",
            label: "Server-side (Kubernetes)",
            steps: [
              { from: "orders", to: "lb", label: "POST http://payments/charge", note: "Client just uses a name." },
              { from: "lb", to: "lb", label: "endpoints = ready pods", note: "Readiness probes decide who receives traffic." },
              { from: "lb", to: "pay", label: "→ ready pod", note: "kube-proxy / mesh routes the call.", tone: "good" },
            ],
            outcome: { tone: "good", text: "clients stay simple; the platform owns discovery and health." },
            stats: [{ label: "Extra hop", value: "virtual IP", tone: "neutral" }, { label: "Client complexity", value: "none", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "leader-election": () => (
    <FlowDemo
      config={{
        title: "Three scheduler pods, one nightly payroll job",
        actors: [
          { id: "a", label: "pod A" },
          { id: "etcd", label: "lease store", sub: "etcd / DB" },
          { id: "b", label: "pod B" },
        ],
        scenarioLabel: "Scenario",
        scenarios: [
          {
            id: "normal",
            label: "Leader renews",
            steps: [
              { from: "a", to: "etcd", label: "acquire lease (15s)", note: "Atomic create-if-absent.", tone: "good" },
              { from: "b", to: "etcd", label: "acquire lease", note: "Already held by A — B stays a follower.", tone: "warn" },
              { from: "a", to: "etcd", label: "renew every 5s", note: "Heartbeat keeps the lease alive." },
              { from: "a", to: "a", label: "run payroll at 02:00", note: "Only the lease holder runs the job.", tone: "good" },
            ],
            outcome: { tone: "good", text: "the job runs exactly once." },
            stats: [{ label: "Job runs", value: "1", tone: "good" }],
          },
          {
            id: "fail",
            label: "Leader dies",
            steps: [
              { from: "a", to: "etcd", label: "holds lease", note: "A is leader." },
              { from: "a", to: "a", label: "crash", note: "A stops renewing.", tone: "bad" },
              { from: "etcd", to: "etcd", label: "lease expires (15s)", note: "No heartbeat, so the lease times out." },
              { from: "b", to: "etcd", label: "acquire lease", note: "B becomes leader.", tone: "good" },
              { from: "b", to: "b", label: "run payroll", note: "Work continues after ~15s.", tone: "good" },
            ],
            outcome: { tone: "good", text: "leases make leadership self-healing; failover time ≈ lease length." },
            stats: [{ label: "Failover", value: "≤ 15s", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "distributed-locks": () => (
    <FlowDemo
      config={{
        title: "GC pause outlives the lock",
        actors: [
          { id: "c1", label: "client 1" },
          { id: "lock", label: "lock svc" },
          { id: "c2", label: "client 2" },
          { id: "store", label: "storage" },
        ],
        scenarioLabel: "Protection",
        scenarios: [
          {
            id: "none",
            label: "TTL lock only",
            steps: [
              { from: "c1", to: "lock", label: "acquire (TTL 10s)", note: "Client 1 holds the lock.", tone: "good" },
              { from: "c1", to: "c1", label: "GC pause 15s", note: "The process freezes, unaware of time passing.", tone: "warn" },
              { from: "lock", to: "lock", label: "TTL expires", note: "Lock released automatically." },
              { from: "c2", to: "lock", label: "acquire", note: "Client 2 legitimately gets the lock.", tone: "good" },
              { from: "c2", to: "store", label: "write file v2", note: "Correct write.", tone: "good" },
              { from: "c1", to: "store", label: "write file v1", note: "Client 1 wakes, still “holding” the lock, and overwrites.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "two writers believed they held the lock — data corrupted." },
            stats: [{ label: "Final data", value: "stale v1", tone: "bad" }],
          },
          {
            id: "fence",
            label: "Fencing tokens",
            steps: [
              { from: "c1", to: "lock", label: "acquire → token 33", note: "Every grant gets a higher number.", tone: "good" },
              { from: "c1", to: "c1", label: "GC pause 15s", note: "Same pause.", tone: "warn" },
              { from: "c2", to: "lock", label: "acquire → token 34", note: "Lock expired; client 2 gets 34.", tone: "good" },
              { from: "c2", to: "store", label: "write (token 34)", note: "Storage remembers the highest token: 34.", tone: "good" },
              { from: "c1", to: "store", label: "write (token 33)", note: "33 < 34 → rejected.", tone: "good" },
            ],
            outcome: { tone: "good", text: "the storage itself enforces ordering, so a stale holder cannot do damage." },
            stats: [{ label: "Final data", value: "v2", tone: "good" }],
          },
        ],
      }}
    />
  ),

  // ── Day 4 ───────────────────────────────────────────────
  "eventual-consistency": () => (
    <FlowDemo
      config={{
        title: "Offline edits on two devices",
        actors: [
          { id: "phone", label: "phone" },
          { id: "server", label: "server" },
          { id: "laptop", label: "laptop" },
        ],
        scenarioLabel: "Resolution",
        scenarios: [
          {
            id: "lww",
            label: "Last writer wins",
            steps: [
              { from: "phone", to: "phone", label: "edit bio = A (10:01)", note: "Offline." },
              { from: "laptop", to: "laptop", label: "edit title = B (10:02)", note: "Offline, different field." },
              { from: "phone", to: "server", label: "sync whole profile", note: "Server stores the phone version." },
              { from: "laptop", to: "server", label: "sync whole profile", note: "Later timestamp wins — the laptop copy has the OLD bio.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "converged, but the bio edit was silently lost." },
            stats: [{ label: "Edits kept", value: "1 of 2", tone: "bad" }],
          },
          {
            id: "merge",
            label: "Field-level merge",
            steps: [
              { from: "phone", to: "phone", label: "edit bio = A", note: "Offline." },
              { from: "laptop", to: "laptop", label: "edit title = B", note: "Offline." },
              { from: "phone", to: "server", label: "sync {bio: A}", note: "Only changed fields, with base version." },
              { from: "laptop", to: "server", label: "sync {title: B}", note: "Different field — merge both.", tone: "good" },
              { from: "server", to: "phone", label: "push merged profile", note: "Both devices converge on bio A + title B.", tone: "good" },
            ],
            outcome: { tone: "good", text: "converged without losing either edit. Same-field conflicts still need a rule or the user." },
            stats: [{ label: "Edits kept", value: "2 of 2", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "idempotent-processing": () => (
    <FlowDemo
      config={{
        title: "WalletCredited event delivered twice",
        actors: [
          { id: "broker", label: "broker" },
          { id: "consumer", label: "consumer" },
          { id: "db", label: "wallet DB" },
        ],
        scenarioLabel: "Consumer",
        scenarios: [
          {
            id: "naive",
            label: "Naive",
            steps: [
              { from: "broker", to: "consumer", label: "evt-71: +₹500", note: "First delivery." },
              { from: "consumer", to: "db", label: "balance = balance + 500", note: "Not idempotent." },
              { from: "broker", to: "consumer", label: "evt-71 again", note: "Redelivered after a lost ack." },
              { from: "consumer", to: "db", label: "balance = balance + 500", note: "Credited twice.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "₹1,000 credited for a ₹500 event." },
            stats: [{ label: "Balance change", value: "+₹1,000", tone: "bad" }],
          },
          {
            id: "dedup",
            label: "Dedup table",
            steps: [
              { from: "broker", to: "consumer", label: "evt-71: +₹500", note: "First delivery." },
              { from: "consumer", to: "db", label: "BEGIN; INSERT processed(evt-71)", note: "Unique constraint on event_id." },
              { from: "consumer", to: "db", label: "UPDATE balance +500; COMMIT", note: "Same transaction as the dedup record.", tone: "good" },
              { from: "broker", to: "consumer", label: "evt-71 again", note: "Redelivered." },
              { from: "consumer", to: "db", label: "INSERT processed(evt-71)", note: "Duplicate key → rollback, then ack.", tone: "good" },
            ],
            outcome: { tone: "good", text: "exactly one credit, however many times the event arrives." },
            stats: [{ label: "Balance change", value: "+₹500", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "clocks-ordering": () => (
    <FlowDemo
      config={{
        title: "Two updates, one skewed clock",
        actors: [
          { id: "a", label: "server A", sub: "clock correct" },
          { id: "db", label: "store" },
          { id: "b", label: "server B", sub: "clock −300ms" },
        ],
        scenarioLabel: "Ordering",
        scenarios: [
          {
            id: "ts",
            label: "Wall-clock timestamps",
            steps: [
              { from: "a", to: "db", label: "status=shipped @ 12:00:00.100", note: "Happens first in real time." },
              { from: "b", to: "db", label: "status=delivered @ 11:59:59.900", note: "Happens 100ms later, but B's clock is 300ms behind.", tone: "warn" },
              { from: "db", to: "db", label: "keep latest timestamp → shipped", note: "Last-writer-wins by timestamp picks the older update.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "the parcel is shown as shipped forever." },
            stats: [{ label: "Final status", value: "shipped (wrong)", tone: "bad" }],
          },
          {
            id: "version",
            label: "Version numbers",
            steps: [
              { from: "a", to: "db", label: "status=shipped, version 4", note: "Store checks version > current (3)." },
              { from: "b", to: "db", label: "status=delivered, version 5", note: "Version 5 > 4, accepted.", tone: "good" },
              { from: "a", to: "db", label: "late retry: shipped v4", note: "4 ≤ 5 → ignored as stale.", tone: "good" },
            ],
            outcome: { tone: "good", text: "logical versions order updates per record; wall clocks are never trusted for correctness." },
            stats: [{ label: "Final status", value: "delivered", tone: "good" }],
          },
        ],
      }}
    />
  ),

  // ── Day 5 ───────────────────────────────────────────────
  "failure-analysis": () => (
    <CompareDemo
      config={{
        title: "Failure table · payroll “pay employee” step",
        optionLabel: "Failure",
        metrics: [{ label: "Likelihood" }, { label: "Impact" }, { label: "Detection speed" }],
        options: [
          {
            id: "dup",
            label: "Runs twice",
            scores: [60, 100, 40],
            code: "detect:  unique(run_id, employee_id) on payments\nrecover: second attempt is a no-op\nuser:    nothing visible",
            verdict: "Prevent with an idempotency key per employee per run — the bank call carries it too.",
            tone: "good",
          },
          {
            id: "never",
            label: "Never runs",
            scores: [30, 90, 30],
            code: "detect:  reconciliation: approved employees without payment row\nrecover: re-enqueue missing ones; alert on-call\nuser:    paid late, notified",
            verdict: "A nightly reconciliation job catches anything the happy path missed.",
            tone: "warn",
          },
          {
            id: "timeout",
            label: "Bank timeout",
            scores: [70, 70, 90],
            code: "detect:  timeout after 10s\nrecover: query bank status by key, then retry if not found\nuser:    “processing” status",
            verdict: "Unknown outcome: check status before retrying — never blind-retry money.",
            tone: "warn",
          },
          {
            id: "late",
            label: "Queue backlog",
            scores: [40, 50, 80],
            code: "detect:  oldest-message-age > 15 min alert\nrecover: scale workers; bank rate limit respected\nuser:    payslips delayed",
            verdict: "Alert on message age, not just depth — it measures user-visible delay.",
            tone: "info",
          },
        ],
      }}
    />
  ),
  "consistency-choices": () => (
    <CompareDemo
      config={{
        title: "Consistency per operation",
        optionLabel: "Operation",
        metrics: [{ label: "Consistency needed" }, { label: "Staleness tolerated", invert: true }, { label: "Cost of a duplicate", invert: true }],
        options: [
          { id: "pay", label: "Salary payment", scores: [100, 0, 100], values: ["strong", "none", "money lost"], verdict: "Strong consistency + idempotency keys + reconciliation. Correctness over speed.", tone: "bad" },
          { id: "notify", label: "Payslip email", scores: [40, 30, 30], values: ["at-least-once", "minutes", "annoying"], verdict: "At-least-once with a dedup key per payslip. A minute late is fine.", tone: "info" },
          { id: "search", label: "Employee search", scores: [20, 50, 0], values: ["eventual", "seconds", "none"], verdict: "Indexed from events; a few seconds of lag is acceptable.", tone: "good" },
          { id: "analytics", label: "Payroll analytics", scores: [10, 100, 10], values: ["eventual", "hours", "none"], verdict: "Batch or delayed stream processing is fine.", tone: "good" },
        ],
      }}
    />
  ),
  "order-payroll-exercise": () => (
    <ArchDemo
      config={{
        title: "Payroll run · reference design",
        height: 240,
        nodes: [
          { id: "ui", label: "admin UI", x: 50, y: 40, layer: 0 },
          { id: "api", label: "payroll API", x: 155, y: 40, layer: 0, w: 96 },
          { id: "orch", label: "run orchestrator", sub: "saga state", x: 155, y: 120, layer: 1, w: 110 },
          { id: "db", label: "Postgres", sub: "runs + outbox", x: 50, y: 120, layer: 1, w: 96 },
          { id: "q", label: "pay queue", x: 275, y: 120, layer: 2 },
          { id: "worker", label: "pay workers", x: 275, y: 40, layer: 2, w: 96 },
          { id: "bank", label: "bank API", x: 375, y: 40, layer: 2 },
          { id: "dlq", label: "DLQ", x: 375, y: 120, layer: 3 },
          { id: "bus", label: "events", sub: "PayslipReady", x: 155, y: 205, layer: 3, w: 100 },
          { id: "mail", label: "email svc", x: 275, y: 205, layer: 3, w: 90 },
          { id: "recon", label: "reconciler", sub: "nightly", x: 50, y: 205, layer: 4, w: 96 },
        ],
        edges: [
          { from: "ui", to: "api", layer: 0 },
          { from: "api", to: "orch", layer: 1 },
          { from: "orch", to: "db", layer: 1 },
          { from: "orch", to: "q", layer: 2, async: true, label: "1 job / employee" },
          { from: "q", to: "worker", layer: 2, async: true },
          { from: "worker", to: "bank", layer: 2, label: "Idempotency-Key" },
          { from: "q", to: "dlq", layer: 3, async: true },
          { from: "db", to: "bus", layer: 3, async: true, label: "outbox relay" },
          { from: "bus", to: "mail", layer: 3, async: true },
          { from: "recon", to: "db", layer: 4 },
        ],
        layers: [
          { label: "Start run", note: "An admin starts run 2026-12. The API validates and creates a run row; approving it is a separate, audited step.", stats: [{ label: "Sync calls", value: "UI → API" }] },
          { label: "Orchestrate", note: "The orchestrator stores saga state per run and per employee (calculated → approved → paying → paid). Restart-safe.", stats: [{ label: "State", value: "in Postgres", tone: "good" }] },
          { label: "Pay", note: "One queue job per employee. Workers call the bank with key run-2026-12:emp-42, so retries can never double-pay.", stats: [{ label: "Duplicate payments", value: "impossible", tone: "good" }, { label: "Bank rate limit", value: "worker concurrency" }] },
          { label: "Notify + isolate", note: "Paid rows write PayslipReady to the outbox in the same transaction; emails go out from events. Repeated failures go to the DLQ with an alert.", stats: [{ label: "Event loss", value: "none (outbox)", tone: "good" }] },
          { label: "Reconcile", note: "Nightly, compare approved vs paid vs bank statements. Any gap is re-enqueued or escalated — the safety net for every unknown.", stats: [{ label: "Drift detection", value: "daily", tone: "good" }] },
        ],
      }}
    />
  ),
};

export default function Week6Demo({ sectionId }: { sectionId: string }) {
  const render = week6Demos[sectionId];
  return render ? <div>{render()}</div> : null;
}
