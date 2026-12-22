"use client";

import type { ReactNode } from "react";
import { BackpressureDemo } from "./BackpressureDemo";
import { ArchDemo } from "./engines/ArchDemo";
import { CompareDemo } from "./engines/CompareDemo";
import { FlowDemo } from "./engines/FlowDemo";
import { StateMachineDemo } from "./engines/StateMachineDemo";
import { KafkaDemo } from "./KafkaDemo";

export const week5Demos: Record<string, () => ReactNode> = {
  // ── Day 1 ───────────────────────────────────────────────
  "sync-vs-async": () => (
    <FlowDemo
      config={{
        title: "POST /signup · with a welcome email",
        actors: [
          { id: "user", label: "browser" },
          { id: "api", label: "API" },
          { id: "queue", label: "queue" },
          { id: "worker", label: "worker" },
          { id: "smtp", label: "email", sub: "provider" },
        ],
        scenarioLabel: "Design",
        scenarios: [
          {
            id: "sync",
            label: "Synchronous",
            steps: [
              { from: "user", to: "api", label: "POST /signup", note: "User submits the form." },
              { from: "api", to: "api", label: "INSERT user", note: "5ms." },
              { from: "api", to: "smtp", label: "send welcome email", note: "The request waits on a third party: 1.2s today, 30s when it is degraded.", tone: "warn" },
              { from: "smtp", to: "api", label: "timeout", note: "The provider is slow — now what? Fail the signup?", tone: "bad" },
              { from: "api", to: "user", label: "500 / 1.2s+", note: "Signup speed and reliability depend on the email provider.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "a slow dependency is now on the critical path of signup." },
            stats: [{ label: "Response time", value: "1.2s → 30s", tone: "bad" }, { label: "Email outage breaks signup", value: "yes", tone: "bad" }],
          },
          {
            id: "async",
            label: "Queue + worker",
            steps: [
              { from: "user", to: "api", label: "POST /signup", note: "User submits the form." },
              { from: "api", to: "api", label: "INSERT user", note: "5ms." },
              { from: "api", to: "queue", label: "enqueue SendWelcome", note: "~2ms: persist the job, don't do it.", tone: "info" },
              { from: "api", to: "user", label: "201 Created / 20ms", note: "The user moves on immediately.", tone: "good" },
              { from: "queue", to: "worker", label: "deliver job", note: "A worker picks it up in the background." },
              { from: "worker", to: "smtp", label: "send email (retries)", note: "If the provider is down, the job retries with backoff.", tone: "good" },
            ],
            outcome: { tone: "good", text: "fast signup; email arrives a few seconds later, even through a provider blip." },
            stats: [{ label: "Response time", value: "~20ms", tone: "good" }, { label: "Email outage breaks signup", value: "no", tone: "good" }],
          },
          {
            id: "job",
            label: "202 + status",
            steps: [
              { from: "user", to: "api", label: "POST /reports", note: "A report takes ~20s to build." },
              { from: "api", to: "queue", label: "enqueue BuildReport", note: "Store a job row: status = queued." },
              { from: "api", to: "user", label: "202 Accepted {jobId}", note: "Location: /jobs/77.", tone: "good" },
              { from: "queue", to: "worker", label: "BuildReport 77", note: "Worker updates progress as it goes." },
              { from: "user", to: "api", label: "GET /jobs/77", note: "UI polls (or gets an SSE/WebSocket push)." },
              { from: "api", to: "user", label: "{status: done, url}", note: "Download link when complete.", tone: "good" },
            ],
            outcome: { tone: "good", text: "long work becomes a trackable job instead of a hanging request." },
            stats: [{ label: "Response time", value: "~30ms", tone: "good" }, { label: "Progress visible", value: "yes", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "queue-fundamentals": () => (
    <CompareDemo
      config={{
        title: "Point-to-point vs publish/subscribe",
        optionLabel: "Model",
        metrics: [{ label: "Copies per message" }, { label: "Spreads work across workers" }, { label: "Independent consumers" }],
        options: [
          {
            id: "p2p",
            label: "Point-to-point",
            scores: [15, 100, 10],
            values: ["1 consumer", "yes", "no"],
            code: "resume.parse queue ──► worker A   (job 1)\n                   ├─► worker B   (job 2)\n                   └─► worker C   (job 3)",
            good: ["Each job handled once", "Add workers to go faster"],
            bad: ["Only one kind of consumer"],
            verdict: "Task queues: each message is work for exactly one of many identical workers.",
            tone: "good",
          },
          {
            id: "pubsub",
            label: "Publish/subscribe",
            scores: [100, 40, 100],
            values: ["every subscriber", "per subscriber", "yes"],
            code: "resume.uploaded ──► parser queue\n                ├─► virus-scan queue\n                └─► analytics queue",
            good: ["New consumers without touching the producer"],
            bad: ["Harder to see the whole workflow"],
            verdict: "Events: every interested service gets its own copy and processes it independently.",
            tone: "info",
          },
        ],
      }}
    />
  ),
  "worker-design": () => (
    <FlowDemo
      config={{
        title: "Deploy sends SIGTERM to a worker with 3 jobs in flight",
        actors: [
          { id: "k8s", label: "orchestrator" },
          { id: "worker", label: "worker" },
          { id: "queue", label: "queue" },
        ],
        scenarioLabel: "Shutdown",
        scenarios: [
          {
            id: "hard",
            label: "Exit immediately",
            steps: [
              { from: "k8s", to: "worker", label: "SIGTERM", note: "New version is rolling out." },
              { from: "worker", to: "worker", label: "process.exit()", note: "Three jobs die halfway: one email sent, its DB update not.", tone: "bad" },
              { from: "queue", to: "queue", label: "visibility timeout", note: "Unacked jobs reappear after the timeout…" },
              { from: "queue", to: "worker", label: "redeliver ×3", note: "…and re-run from scratch. Non-idempotent jobs send duplicate emails.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "half-done work and duplicates on every deploy." },
            stats: [{ label: "Jobs interrupted", value: "3", tone: "bad" }],
          },
          {
            id: "graceful",
            label: "Graceful",
            steps: [
              { from: "k8s", to: "worker", label: "SIGTERM", note: "New version is rolling out." },
              { from: "worker", to: "queue", label: "stop fetching", note: "Close the consumer: no new jobs taken.", tone: "info" },
              { from: "worker", to: "worker", label: "finish 3 in-flight jobs", note: "Within the grace period (e.g. 30s).", tone: "good" },
              { from: "worker", to: "queue", label: "ack ×3", note: "Each acked after its side effects succeed.", tone: "good" },
              { from: "worker", to: "k8s", label: "exit 0", note: "Clean shutdown before SIGKILL.", tone: "good" },
            ],
            outcome: { tone: "good", text: "deploys are invisible; idempotency still covers the rare hard crash." },
            stats: [{ label: "Jobs interrupted", value: "0", tone: "good" }],
          },
        ],
      }}
    />
  ),

  // ── Day 2 ───────────────────────────────────────────────
  rabbitmq: () => (
    <CompareDemo
      config={{
        title: "RabbitMQ exchanges · message key job.created.pune",
        optionLabel: "Exchange",
        metrics: [{ label: "Routing flexibility" }, { label: "Simplicity" }],
        options: [
          {
            id: "direct",
            label: "Direct",
            scores: [35, 90],
            code: "bind q.pune  key = job.created.pune   ✓ receives\nbind q.delhi key = job.created.delhi  ✗",
            good: ["Exact key match — easy to reason about"],
            verdict: "Direct: the routing key must equal the binding key. Good for task routing by type.",
            tone: "info",
          },
          {
            id: "topic",
            label: "Topic",
            scores: [90, 60],
            code: "bind q.search   job.created.*   ✓\nbind q.pune-ops *.*.pune        ✓\nbind q.billing  billing.#       ✗",
            good: ["Wildcards: * one word, # zero or more words"],
            verdict: "Topic: pattern matching on dotted keys — many consumers choose what they care about.",
            tone: "good",
          },
          {
            id: "fanout",
            label: "Fanout",
            scores: [10, 100],
            code: "q.search   ✓\nq.notify   ✓\nq.audit    ✓   (routing key ignored)",
            good: ["Broadcast to every bound queue"],
            verdict: "Fanout: pub/sub broadcast. Every bound queue gets a copy.",
            tone: "info",
          },
        ],
      }}
    />
  ),
  kafka: () => <KafkaDemo />,
  bullmq: () => (
    <CompareDemo
      config={{
        title: "Picking a messaging tool",
        optionLabel: "Tool",
        metrics: [
          { label: "Event replay / retention" },
          { label: "Routing flexibility" },
          { label: "Throughput at scale" },
          { label: "Ops simplicity (Node app)" },
        ],
        options: [
          {
            id: "bull",
            label: "BullMQ",
            scores: [10, 30, 50, 95],
            code: "const q = new Queue('emails', { connection });\nawait q.add('welcome', { userId }, {\n  attempts: 5, backoff: { type: 'exponential', delay: 1000 },\n  delay: 60_000,          // send in 1 minute\n});\nnew Worker('emails', async (job) => send(job.data), { connection, concurrency: 10 });",
            good: ["Delays, cron, priorities, retries built in", "Reuses your Redis"],
            bad: ["Bounded by Redis memory", "Not an event log"],
            verdict: "Application background jobs in Node.js: emails, reports, scheduled tasks.",
            tone: "good",
          },
          {
            id: "rabbit",
            label: "RabbitMQ",
            scores: [15, 95, 70, 60],
            good: ["Exchanges and routing", "Mature acks, DLX, priorities"],
            bad: ["Messages gone once consumed", "Another broker to run"],
            verdict: "Task distribution across services with flexible routing rules.",
            tone: "info",
          },
          {
            id: "kafka",
            label: "Kafka",
            scores: [100, 30, 100, 25],
            good: ["Durable log, replay from any offset", "Massive throughput, many consumer groups"],
            bad: ["Partition planning, heavier ops", "No per-message delay or priority"],
            verdict: "Event streaming: many services consume the same events, replay, analytics, CDC.",
            tone: "info",
          },
        ],
      }}
    />
  ),

  // ── Day 3 ───────────────────────────────────────────────
  "delivery-semantics": () => (
    <FlowDemo
      config={{
        title: "Consumer crashes after charging a card",
        actors: [
          { id: "broker", label: "broker" },
          { id: "consumer", label: "consumer" },
          { id: "psp", label: "payments", sub: "provider" },
        ],
        scenarioLabel: "Semantics",
        scenarios: [
          {
            id: "most",
            label: "At-most-once",
            steps: [
              { from: "broker", to: "consumer", label: "ChargeOrder #9", note: "Message delivered." },
              { from: "consumer", to: "broker", label: "ack (first!)", note: "Ack before doing the work.", tone: "warn" },
              { from: "consumer", to: "consumer", label: "crash", note: "Process dies before charging.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "the message is gone and the order was never charged — lost work." },
            stats: [{ label: "Charges", value: "0", tone: "bad" }, { label: "Duplicates possible", value: "no" }],
          },
          {
            id: "least",
            label: "At-least-once",
            steps: [
              { from: "broker", to: "consumer", label: "ChargeOrder #9", note: "Message delivered." },
              { from: "consumer", to: "psp", label: "charge $40", note: "Side effect happens.", tone: "good" },
              { from: "consumer", to: "consumer", label: "crash before ack", note: "Process dies right after charging.", tone: "bad" },
              { from: "broker", to: "consumer", label: "redeliver #9", note: "No ack, so the broker delivers again." },
              { from: "consumer", to: "psp", label: "charge $40 again", note: "The customer pays twice.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "nothing lost, but a duplicate side effect." },
            stats: [{ label: "Charges", value: "2", tone: "bad" }, { label: "Duplicates possible", value: "yes", tone: "warn" }],
          },
          {
            id: "effective",
            label: "At-least-once + idempotent",
            steps: [
              { from: "broker", to: "consumer", label: "ChargeOrder #9", note: "Message delivered." },
              { from: "consumer", to: "psp", label: "charge (Idempotency-Key: order-9)", note: "The provider records the key.", tone: "good" },
              { from: "consumer", to: "consumer", label: "crash before ack", note: "Same crash as before.", tone: "bad" },
              { from: "broker", to: "consumer", label: "redeliver #9", note: "Redelivered." },
              { from: "consumer", to: "psp", label: "charge (same key)", note: "Provider returns the original result; no new charge.", tone: "good" },
              { from: "consumer", to: "broker", label: "ack", note: "Done.", tone: "good" },
            ],
            outcome: { tone: "good", text: "effectively-once: duplicates are delivered but have no extra effect." },
            stats: [{ label: "Charges", value: "1", tone: "good" }, { label: "Duplicates possible", value: "harmless", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "ack-visibility": () => (
    <FlowDemo
      config={{
        title: "SQS visibility timeout = 30s, job takes 90s",
        actors: [
          { id: "q", label: "queue" },
          { id: "w1", label: "worker 1" },
          { id: "w2", label: "worker 2" },
        ],
        scenarioLabel: "Setup",
        scenarios: [
          {
            id: "short",
            label: "Timeout too short",
            steps: [
              { from: "q", to: "w1", label: "receive job 5 (hidden 30s)", note: "Message becomes invisible to others." },
              { from: "w1", to: "w1", label: "working… 30s", note: "Still only a third done." },
              { from: "q", to: "w2", label: "job 5 visible again → w2", note: "Timeout expired with no delete, so it is redelivered.", tone: "warn" },
              { from: "w1", to: "q", label: "delete (90s)", note: "Worker 1 finishes.", tone: "good" },
              { from: "w2", to: "q", label: "delete (120s)", note: "Worker 2 did the whole job again.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "every long job runs at least twice." },
            stats: [{ label: "Executions", value: "2+", tone: "bad" }],
          },
          {
            id: "heartbeat",
            label: "Heartbeat",
            steps: [
              { from: "q", to: "w1", label: "receive job 5 (hidden 30s)", note: "Start processing." },
              { from: "w1", to: "q", label: "extend visibility +30s", note: "ChangeMessageVisibility every 20s while working.", tone: "info" },
              { from: "w1", to: "q", label: "extend visibility +30s", note: "Still alive, still working.", tone: "info" },
              { from: "w1", to: "q", label: "delete (90s)", note: "Done and acknowledged.", tone: "good" },
            ],
            outcome: { tone: "good", text: "one execution; if worker 1 dies, heartbeats stop and the job returns within 30s." },
            stats: [{ label: "Executions", value: "1", tone: "good" }, { label: "Crash recovery", value: "≤ 30s", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "dead-letter": () => (
    <StateMachineDemo
      config={{
        title: "A message's life · max 3 attempts",
        initial: "queued",
        height: 210,
        states: [
          { id: "queued", label: "queued", x: 60, y: 60, note: "Waiting in the main queue.", tone: "neutral" },
          { id: "processing", label: "processing", x: 200, y: 60, note: "Delivered to a consumer, not yet acked.", tone: "info" },
          { id: "retry", label: "retry wait", x: 200, y: 160, note: "Failed; waiting with backoff before the next attempt.", tone: "warn" },
          { id: "done", label: "acked", x: 340, y: 60, note: "Processed and acknowledged — removed from the queue.", tone: "good" },
          { id: "dlq", label: "dead letter", x: 340, y: 160, note: "Parked with its error after max attempts. Alert fires; fix the bug, then replay.", tone: "bad" },
        ],
        events: [
          { id: "deliver", label: "Deliver", from: ["queued"], to: "processing" },
          { id: "ok", label: "Succeeds → ack", from: ["processing"], to: "done" },
          { id: "fail", label: "Transient error", from: ["processing"], to: "retry", note: "Attempt failed (timeout). Will retry with backoff." },
          { id: "again", label: "Backoff elapsed", from: ["retry"], to: "processing" },
          { id: "poison", label: "3rd failure / bad payload", from: ["processing", "retry"], to: "dlq", note: "Malformed PDF fails every time — isolate it so it stops blocking healthy messages." },
          { id: "replay", label: "Replay after fix", from: ["dlq"], to: "queued", rejectNote: "Only dead-lettered messages are replayed." },
        ],
      }}
    />
  ),

  // ── Day 4 ───────────────────────────────────────────────
  "events-commands": () => (
    <CompareDemo
      config={{
        title: "Command or event?",
        optionLabel: "Message",
        metrics: [{ label: "Number of handlers" }, { label: "Sender knows receiver" }, { label: "Can be rejected" }],
        options: [
          {
            id: "cmd",
            label: "SendWelcomeEmail",
            scores: [10, 100, 100],
            values: ["exactly 1", "yes", "yes"],
            code: '{ "type": "SendWelcomeEmail", "userId": 7, "template": "welcome-v3" }',
            good: ["Clear intent and ownership"],
            bad: ["Sender depends on the receiver's existence"],
            verdict: "A command: imperative, directed at one handler that may refuse.",
            tone: "info",
          },
          {
            id: "thin",
            label: "UserSignedUp (thin)",
            scores: [100, 0, 0],
            values: ["0..many", "no", "no — it happened"],
            code: '{ "type": "UserSignedUp", "version": 1,\n  "eventId": "e-81f", "occurredAt": "2026-12-18T10:02:11Z",\n  "userId": 7 }',
            good: ["Small, stable schema"],
            bad: ["Consumers call back for details — coupling and load"],
            verdict: "A thin event: a past-tense fact with IDs. Consumers fetch what they need.",
            tone: "good",
          },
          {
            id: "fat",
            label: "UserSignedUp (fat)",
            scores: [100, 0, 0],
            values: ["0..many", "no", "no — it happened"],
            code: '{ "type": "UserSignedUp", "version": 2,\n  "eventId": "e-81f", "occurredAt": "2026-12-18T10:02:11Z",\n  "user": { "id": 7, "email": "…", "plan": "free", "city": "Pune" } }',
            good: ["Consumers need no callback", "Works if the source is down"],
            bad: ["Larger payload; schema changes ripple further"],
            verdict: "A fat event (event-carried state). Version it and only add optional fields.",
            tone: "good",
          },
        ],
      }}
    />
  ),
  pubsub: () => (
    <ArchDemo
      config={{
        title: "JobPublished fan-out",
        height: 210,
        nodes: [
          { id: "jobs", label: "job service", x: 70, y: 105, layer: 0, w: 96 },
          { id: "topic", label: "JobPublished", sub: "topic", x: 200, y: 105, layer: 0, w: 100 },
          { id: "search", label: "search indexer", x: 345, y: 40, layer: 1, w: 104 },
          { id: "notify", label: "notifications", x: 345, y: 105, layer: 2, w: 104 },
          { id: "digest", label: "weekly digest", x: 345, y: 170, layer: 3, w: 104 },
        ],
        edges: [
          { from: "jobs", to: "topic", layer: 0 },
          { from: "topic", to: "search", layer: 1, async: true },
          { from: "topic", to: "notify", layer: 2, async: true },
          { from: "topic", to: "digest", layer: 3, async: true },
        ],
        layers: [
          { label: "Producer", note: "The job service publishes one fact: a job was published. It does not know or care who listens.", stats: [{ label: "Subscribers", value: "0" }] },
          { label: "+ Search", note: "The search indexer subscribes with its own queue and updates the index. If it is down, events wait for it.", stats: [{ label: "Subscribers", value: "1" }, { label: "Producer changes", value: "none", tone: "good" }] },
          { label: "+ Notifications", note: "Notifications alert matching candidates. A failure here never affects search.", stats: [{ label: "Subscribers", value: "2" }, { label: "Producer changes", value: "none", tone: "good" }] },
          { label: "+ Digest", note: "A brand-new feature is just another subscriber. Trade-off: the overall workflow is now spread across services — keep an event catalog with owners.", stats: [{ label: "Subscribers", value: "3" }, { label: "Visibility of workflow", value: "lower", tone: "warn" }] },
        ],
      }}
    />
  ),
  outbox: () => (
    <FlowDemo
      config={{
        title: "Placing an order and publishing OrderPlaced",
        actors: [
          { id: "api", label: "order svc" },
          { id: "db", label: "Postgres" },
          { id: "relay", label: "relay" },
          { id: "broker", label: "broker" },
        ],
        scenarioLabel: "Design",
        scenarios: [
          {
            id: "dual",
            label: "Dual write",
            steps: [
              { from: "api", to: "db", label: "INSERT order; COMMIT", note: "The order is saved.", tone: "good" },
              { from: "api", to: "broker", label: "publish OrderPlaced", note: "Broker is briefly unreachable…", lost: true, tone: "bad" },
              { from: "api", to: "api", label: "crash / timeout", note: "No retry survives a process crash.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "order exists but no event: no email, no stock reservation, ever." },
            stats: [{ label: "Order saved", value: "yes" }, { label: "Event published", value: "no", tone: "bad" }],
          },
          {
            id: "outbox",
            label: "Transactional outbox",
            steps: [
              { from: "api", to: "db", label: "BEGIN", note: "One local transaction." },
              { from: "api", to: "db", label: "INSERT order", note: "Business row." },
              { from: "api", to: "db", label: "INSERT outbox(OrderPlaced)", note: "Event row in the same database.", tone: "info" },
              { from: "api", to: "db", label: "COMMIT", note: "Both or neither — atomically.", tone: "good" },
              { from: "relay", to: "db", label: "poll unsent outbox rows", note: "Or stream them via CDC from the WAL." },
              { from: "relay", to: "broker", label: "publish OrderPlaced", note: "Retries until the broker accepts.", tone: "good" },
              { from: "relay", to: "db", label: "mark sent", note: "If the relay crashes before this, it publishes again — consumers dedupe by eventId.", tone: "warn" },
            ],
            outcome: { tone: "good", text: "the event is published if and only if the order committed (at-least-once)." },
            stats: [{ label: "Order saved", value: "yes", tone: "good" }, { label: "Event published", value: "guaranteed", tone: "good" }],
          },
        ],
      }}
    />
  ),

  // ── Day 5 ───────────────────────────────────────────────
  "workflow-states": () => (
    <StateMachineDemo
      config={{
        title: "Export job lifecycle",
        initial: "queued",
        height: 220,
        states: [
          { id: "queued", label: "queued", x: 60, y: 60, note: "Accepted; waiting for a worker.", tone: "neutral" },
          { id: "running", label: "running", x: 190, y: 60, note: "A worker is processing. Progress and attempt count are stored.", tone: "info" },
          { id: "retrying", label: "retrying", x: 190, y: 170, note: "Last attempt failed with a transient error; waiting to retry.", tone: "warn" },
          { id: "completed", label: "completed", x: 330, y: 60, note: "Terminal. Result URL stored.", tone: "good" },
          { id: "failed", label: "failed", x: 330, y: 170, note: "Terminal. Error stored and shown to the user.", tone: "bad" },
          { id: "cancelled", label: "cancelled", x: 60, y: 170, note: "Terminal. A late-finishing worker must not overwrite this.", tone: "neutral" },
        ],
        events: [
          { id: "start", label: "Worker picks up", from: ["queued"], to: "running" },
          { id: "finish", label: "Worker finishes", from: ["running"], to: "completed", rejectNote: "Guard with UPDATE … WHERE status = 'running' so a cancelled or failed job stays that way." },
          { id: "err", label: "Transient error", from: ["running"], to: "retrying" },
          { id: "retry", label: "Retry", from: ["retrying"], to: "running" },
          { id: "giveup", label: "Max attempts", from: ["retrying"], to: "failed" },
          { id: "cancel", label: "User cancels", from: ["queued", "running", "retrying"], to: "cancelled", rejectNote: "Terminal states cannot be cancelled." },
        ],
      }}
    />
  ),
  backpressure: () => <BackpressureDemo />,
  "scraping-pipeline": () => (
    <ArchDemo
      config={{
        title: "Job-scraping pipeline",
        height: 230,
        nodes: [
          { id: "sched", label: "scheduler", sub: "cron per source", x: 60, y: 40, layer: 0, w: 92 },
          { id: "fetchq", label: "fetch queue", x: 180, y: 40, layer: 0, w: 92 },
          { id: "fetch", label: "fetchers", sub: "per-site limits", x: 310, y: 40, layer: 1, w: 100 },
          { id: "raw", label: "raw HTML", sub: "S3 snapshots", x: 310, y: 120, layer: 1, w: 100 },
          { id: "parse", label: "parsers", x: 180, y: 120, layer: 2, w: 92 },
          { id: "dedupe", label: "normalize + dedupe", x: 60, y: 120, layer: 3, w: 110 },
          { id: "db", label: "Postgres", sub: "jobs", x: 60, y: 200, layer: 3, w: 92 },
          { id: "search", label: "search index", x: 200, y: 200, layer: 4, w: 100 },
          { id: "runs", label: "run metrics", sub: "status / errors", x: 330, y: 200, layer: 4, w: 100 },
        ],
        edges: [
          { from: "sched", to: "fetchq", layer: 0, async: true },
          { from: "fetchq", to: "fetch", layer: 1, async: true },
          { from: "fetch", to: "raw", layer: 1 },
          { from: "raw", to: "parse", layer: 2, async: true },
          { from: "parse", to: "dedupe", layer: 3, async: true },
          { from: "dedupe", to: "db", layer: 3 },
          { from: "db", to: "search", layer: 4, async: true },
          { from: "fetch", to: "runs", layer: 4 },
        ],
        layers: [
          { label: "Schedule", note: "A scheduler enqueues one fetch job per source page on each source's own cadence.", stats: [{ label: "Sources", value: "500" }] },
          { label: "Fetch", note: "Fetchers respect per-site rate limits and robots rules, and store raw HTML snapshots. Network errors retry with backoff here only.", stats: [{ label: "Concurrency", value: "per source", tone: "good" }] },
          { label: "Parse", note: "Parsers read snapshots, not the network. When a site changes its HTML, fix the parser and replay — no refetching.", stats: [{ label: "Replayable", value: "yes", tone: "good" }] },
          { label: "Normalize + dedupe", note: "Normalize titles, locations and salaries. Fingerprint = hash(normalized URL + title + company) makes upserts idempotent.", stats: [{ label: "Duplicate jobs", value: "upserted", tone: "good" }] },
          { label: "Index + observe", note: "Index changes into search asynchronously. Record every run's counts, errors and duration so a silently broken source is noticed.", stats: [{ label: "Broken-source detection", value: "alerts on 0 jobs", tone: "good" }] },
        ],
      }}
    />
  ),
};

export default function Week5Demo({ sectionId }: { sectionId: string }) {
  const render = week5Demos[sectionId];
  return render ? <div>{render()}</div> : null;
}
