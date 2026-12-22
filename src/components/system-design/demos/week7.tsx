"use client";

import type { ReactNode } from "react";
import { ArchDemo } from "./engines/ArchDemo";
import { CompareDemo } from "./engines/CompareDemo";
import { EstimatorDemo, fmtNum } from "./engines/EstimatorDemo";
import { FlowDemo } from "./engines/FlowDemo";
import { StateMachineDemo } from "./engines/StateMachineDemo";
import { TraceDemo } from "./TraceDemo";

export const week7Demos: Record<string, () => ReactNode> = {
  // ── Day 1 ───────────────────────────────────────────────
  monolith: () => (
    <CompareDemo
      config={{
        title: "Monolith shapes",
        optionLabel: "Shape",
        metrics: [
          { label: "Dev & deploy simplicity" },
          { label: "Boundary clarity" },
          { label: "Independent scaling" },
          { label: "Team autonomy" },
        ],
        options: [
          {
            id: "ball",
            label: "Big ball of mud",
            scores: [70, 10, 10, 10],
            code: "src/\n  routes/ jobs.ts  (imports billing/db directly)\n  billing.ts (reads users table, sends emails)\n  utils.ts   (2,400 lines)",
            bad: ["Any change can break anything", "Tests slow and flaky"],
            verdict: "Every module reaches into every other. The problem isn't the monolith — it's the missing boundaries.",
            tone: "bad",
          },
          {
            id: "modular",
            label: "Modular monolith",
            scores: [90, 80, 25, 55],
            code: "src/modules/\n  jobs/     index.ts (public API) · internal/\n  billing/  index.ts · internal/\n  users/    index.ts · internal/\n// lint rule: import only from modules/*/index.ts",
            good: ["One deploy, real transactions", "Boundaries ready for later extraction"],
            bad: ["Scales as one unit"],
            verdict: "The best default for most teams: microservice-style boundaries without the network.",
            tone: "good",
          },
        ],
      }}
    />
  ),
  microservices: () => (
    <FlowDemo
      config={{
        title: "Changing how refunds work",
        actors: [
          { id: "team", label: "orders team" },
          { id: "orders", label: "orders svc" },
          { id: "payments", label: "payments svc" },
        ],
        scenarioLabel: "Architecture",
        scenarios: [
          {
            id: "distmono",
            label: "Distributed monolith",
            steps: [
              { from: "orders", to: "payments", label: "SELECT * FROM payments.refunds", note: "Orders reads payments' tables directly.", tone: "warn" },
              { from: "team", to: "payments", label: "rename refunds.amount", note: "Payments changes its own schema…" },
              { from: "orders", to: "orders", label: "500 errors", note: "…and orders breaks in production.", tone: "bad" },
              { from: "team", to: "team", label: "coordinate joint deploy", note: "Both teams must release together from now on.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "network costs of microservices, coupling of a monolith." },
            stats: [{ label: "Independent deploys", value: "no", tone: "bad" }],
          },
          {
            id: "owned",
            label: "Owned data + contract",
            steps: [
              { from: "orders", to: "payments", label: "GET /v1/refunds?orderId=9", note: "Only the published API is used.", tone: "good" },
              { from: "team", to: "payments", label: "rename internal column", note: "Internal change, API unchanged.", tone: "good" },
              { from: "payments", to: "orders", label: "same v1 response", note: "Contract tests prove compatibility in CI.", tone: "good" },
            ],
            outcome: { tone: "good", text: "each team deploys on its own schedule." },
            stats: [{ label: "Independent deploys", value: "yes", tone: "good" }],
          },
        ],
      }}
    />
  ),
  decomposition: () => (
    <StateMachineDemo
      config={{
        title: "Strangler fig · extracting search from the monolith",
        initial: "mono",
        height: 200,
        states: [
          { id: "mono", label: "all in monolith", x: 70, y: 50, note: "Every route is served by the monolith.", tone: "neutral" },
          { id: "proxy", label: "proxy in front", x: 210, y: 50, note: "A routing layer sits in front; 100% still goes to the monolith. No behaviour change.", tone: "info" },
          { id: "shadow", label: "shadow traffic", x: 350, y: 50, note: "New search service gets copies of requests; results are compared, not returned.", tone: "info" },
          { id: "canary", label: "10% to new", x: 350, y: 150, note: "Proxy routes 10% of /search to the new service. Easy to switch back.", tone: "warn" },
          { id: "all", label: "100% to new", x: 210, y: 150, note: "All search traffic on the new service.", tone: "good" },
          { id: "delete", label: "old code removed", x: 70, y: 150, note: "Delete the monolith's search module. Repeat for the next capability.", tone: "good" },
        ],
        events: [
          { id: "p", label: "Add routing proxy", from: ["mono"], to: "proxy" },
          { id: "s", label: "Shadow requests", from: ["proxy"], to: "shadow" },
          { id: "c", label: "Shift 10%", from: ["shadow"], to: "canary" },
          { id: "back", label: "Errors → shift back", from: ["canary"], to: "proxy", note: "Rollback is just a routing change." },
          { id: "a", label: "Shift 100%", from: ["canary"], to: "all" },
          { id: "d", label: "Delete old module", from: ["all"], to: "delete" },
          { id: "big", label: "Big-bang rewrite", from: [], to: "mono", rejectNote: "Strangler fig replaces one route at a time so every step is reversible." },
        ],
      }}
    />
  ),

  // ── Day 2 ───────────────────────────────────────────────
  "app-scaling": () => (
    <CompareDemo
      config={{
        title: "Autoscaling signal",
        optionLabel: "Workload",
        metrics: [{ label: "CPU-based scaling fit" }, { label: "Queue-depth scaling fit" }, { label: "RPS-based scaling fit" }],
        options: [
          {
            id: "api",
            label: "Stateless API",
            scores: [80, 0, 90],
            code: "target: 70% CPU   or   300 req/s per instance\nmin: 3 (one per AZ) · max: 30\nscale-in: drain connections 30s",
            verdict: "APIs scale well on CPU or request rate. Keep a minimum per availability zone.",
            tone: "good",
          },
          {
            id: "worker",
            label: "I/O-bound workers",
            scores: [15, 100, 0],
            code: "desired = ceil(queue_depth / 500)\n# 10,000 waiting → 20 workers, even at 15% CPU",
            verdict: "Workers waiting on APIs look idle on CPU. Scale on backlog (KEDA, SQS metrics).",
            tone: "good",
          },
          {
            id: "stateful",
            label: "Sticky sessions",
            scores: [20, 0, 20],
            code: "session in memory on instance 3\n→ instance 3 scaled in → users logged out",
            bad: ["Scale-in loses state", "Load uneven across instances"],
            verdict: "Move sessions to Redis or signed tokens first — stateless instances are what make autoscaling safe.",
            tone: "bad",
          },
        ],
      }}
    />
  ),
  "read-scaling": () => (
    <EstimatorDemo
      config={{
        title: "Read load after each step",
        inputs: [
          { id: "rps", label: "Read queries / s (today)", min: 500, max: 50000, step: 500, value: 8000, format: fmtNum },
          { id: "fix", label: "Query fixes cut cost by (%)", min: 0, max: 80, step: 5, value: 40, format: (v) => `${v}%` },
          { id: "hit", label: "Cache hit ratio (%)", min: 0, max: 98, step: 1, value: 85, format: (v) => `${v}%` },
          { id: "replicas", label: "Read replicas", min: 0, max: 5, step: 1, value: 2 },
        ],
        compute: (v) => {
          const capacity = 3000; // primary can serve this many "unit" reads/s
          const afterFix = v.rps * (1 - v.fix / 100);
          const afterCache = afterFix * (1 - v.hit / 100);
          const perNode = afterCache / (1 + v.replicas);
          const util = perNode / capacity;
          return {
            outputs: [
              { label: "After query fixes", value: `${fmtNum(Math.round(afterFix))}/s` },
              { label: "After cache", value: `${fmtNum(Math.round(afterCache))}/s`, tone: "info" },
              { label: "Primary utilization", value: `${Math.round(util * 100)}%`, tone: util > 0.8 ? "bad" : util > 0.6 ? "warn" : "good", hint: `${1 + v.replicas} nodes share reads` },
            ],
            note:
              util > 0.8
                ? "Still saturated. Look at precomputed aggregates or moving search to a search engine before sharding."
                : "Comfortable headroom — no sharding needed. Query fixes and caching did most of the work.",
            tone: util > 0.8 ? "bad" : "good",
          };
        },
      }}
    />
  ),
  "workload-isolation": () => (
    <ArchDemo
      config={{
        title: "Separating workloads",
        height: 220,
        nodes: [
          { id: "lb", label: "load balancer", x: 70, y: 40, layer: 0, w: 100 },
          { id: "api", label: "API pool", x: 200, y: 40, layer: 0 },
          { id: "primary", label: "primary", x: 340, y: 40, layer: 0 },
          { id: "q", label: "queues", sub: "high / low", x: 200, y: 120, layer: 1 },
          { id: "workers", label: "workers", x: 70, y: 120, layer: 1 },
          { id: "replica", label: "replica", sub: "reports", x: 340, y: 120, layer: 2 },
          { id: "wh", label: "warehouse", sub: "analytics", x: 340, y: 195, layer: 3, w: 90 },
          { id: "tenant", label: "big tenant", sub: "own pool", x: 70, y: 195, layer: 4, w: 90 },
        ],
        edges: [
          { from: "lb", to: "api", layer: 0 },
          { from: "api", to: "primary", layer: 0 },
          { from: "api", to: "q", layer: 1, async: true },
          { from: "q", to: "workers", layer: 1, async: true },
          { from: "primary", to: "replica", layer: 2, async: true },
          { from: "replica", to: "wh", layer: 3, async: true, label: "ETL" },
          { from: "lb", to: "tenant", layer: 4 },
        ],
        layers: [
          { label: "One pool", note: "API requests, exports and analytics all hit the same servers and the same primary. A monthly export slows every user.", stats: [{ label: "p99 during export", value: "2.4s", tone: "bad" }] },
          { label: "+ Workers", note: "Slow work goes to queues with separate high- and low-priority workers. The API only enqueues.", stats: [{ label: "p99 during export", value: "900ms", tone: "warn" }] },
          { label: "+ Report replica", note: "Exports and reports read from a replica, so large scans never compete with user traffic on the primary.", stats: [{ label: "p99 during export", value: "180ms", tone: "good" }] },
          { label: "+ Warehouse", note: "Analytics runs in a warehouse fed by ETL/CDC — heavy aggregations never touch OLTP.", stats: [{ label: "Analytics impact", value: "none", tone: "good" }] },
          { label: "+ Tenant isolation", note: "The largest customer gets its own pool (and maybe database), so its spikes can't hurt everyone else.", stats: [{ label: "Noisy neighbour risk", value: "contained", tone: "good" }] },
        ],
      }}
    />
  ),

  // ── Day 3 ───────────────────────────────────────────────
  containers: () => (
    <CompareDemo
      config={{
        title: "Dockerfile for a Node API",
        optionLabel: "Build",
        metrics: [{ label: "Image size", invert: true }, { label: "Attack surface", invert: true }, { label: "Rebuild speed" }],
        options: [
          {
            id: "naive",
            label: "Naive",
            scores: [100, 100, 20],
            values: ["1.2 GB", "compilers, dev deps", "slow"],
            code: "FROM node:22\nCOPY . .\nRUN npm install\nRUN npm run build\nENV DATABASE_URL=postgres://admin:secret@…   # baked-in secret!\nCMD [\"node\", \"dist/server.js\"]",
            bad: ["Secret in an image layer forever", "Any file change reinstalls all deps"],
            verdict: "Large, slow, and it leaks a secret to anyone who can pull the image.",
            tone: "bad",
          },
          {
            id: "multi",
            label: "Multi-stage",
            scores: [15, 20, 90],
            values: ["180 MB", "runtime only", "fast (cached deps)"],
            code: "FROM node:22 AS build\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci                      # cached unless deps change\nCOPY . .\nRUN npm run build && npm prune --omit=dev\n\nFROM node:22-slim\nWORKDIR /app\nCOPY --from=build /app/dist ./dist\nCOPY --from=build /app/node_modules ./node_modules\nUSER node\nHEALTHCHECK CMD node dist/health.js\nCMD [\"node\", \"dist/server.js\"]   # config via env at runtime",
            good: ["Small runtime image, non-root user", "Dependency layer cached"],
            verdict: "Build in one stage, ship only what runs. Secrets come from the environment or a secret manager at runtime.",
            tone: "good",
          },
        ],
      }}
    />
  ),
  "deploy-strategies": () => (
    <CompareDemo
      config={{
        title: "Release strategies",
        optionLabel: "Strategy",
        metrics: [
          { label: "Rollback speed" },
          { label: "Users exposed to a bad release", invert: true },
          { label: "Extra infrastructure", invert: true },
        ],
        options: [
          {
            id: "rolling",
            label: "Rolling",
            scores: [40, 70, 10],
            values: ["minutes (roll again)", "growing share", "+1 instance"],
            verdict: "Default in Kubernetes. Old and new versions run side by side during rollout — both must be compatible.",
            tone: "info",
          },
          {
            id: "bluegreen",
            label: "Blue-green",
            scores: [100, 100, 100],
            values: ["seconds (switch back)", "everyone at once", "2× environment"],
            verdict: "Instant switch and instant rollback, but all users hit the new version together and you pay for two environments.",
            tone: "info",
          },
          {
            id: "canary",
            label: "Canary",
            scores: [90, 10, 30],
            values: ["seconds", "5% first", "small"],
            code: "5% → watch errors/latency 10 min → 25% → 50% → 100%\nauto-rollback if error rate > baseline + 1%",
            verdict: "Limits blast radius with real traffic. Needs good metrics to judge the canary automatically.",
            tone: "good",
          },
          {
            id: "flags",
            label: "Feature flags",
            scores: [100, 5, 0],
            values: ["instant (flip flag)", "chosen users", "none"],
            code: "if (flags.isOn('new-checkout', user)) return newCheckout();\nreturn oldCheckout();",
            verdict: "Deploy dark, release to staff → 1% → all. Remove stale flags or they become debt.",
            tone: "good",
          },
        ],
      }}
    />
  ),
  "cloud-basics": () => (
    <ArchDemo
      config={{
        title: "A production VPC across two availability zones",
        height: 230,
        nodes: [
          { id: "net", label: "internet", x: 210, y: 25, layer: 0 },
          { id: "alb", label: "load balancer", sub: "public subnets", x: 210, y: 85, layer: 0, w: 110 },
          { id: "app1", label: "app (AZ a)", sub: "private", x: 110, y: 145, layer: 1, w: 90 },
          { id: "app2", label: "app (AZ b)", sub: "private", x: 310, y: 145, layer: 1, w: 90 },
          { id: "db1", label: "Postgres", sub: "primary · AZ a", x: 110, y: 210, layer: 2, w: 96 },
          { id: "db2", label: "standby", sub: "AZ b", x: 310, y: 210, layer: 2, w: 90 },
          { id: "s3", label: "S3 + KMS", x: 210, y: 210, layer: 3, w: 80 },
        ],
        edges: [
          { from: "net", to: "alb", layer: 0, label: "443 only" },
          { from: "alb", to: "app1", layer: 1 },
          { from: "alb", to: "app2", layer: 1 },
          { from: "app1", to: "db1", layer: 2 },
          { from: "app2", to: "db1", layer: 2 },
          { from: "db1", to: "db2", layer: 2, async: true, label: "sync" },
          { from: "app2", to: "s3", layer: 3, label: "IAM role" },
        ],
        layers: [
          { label: "Edge", note: "Only the load balancer is internet-facing, in public subnets. Its security group allows 443 from anywhere.", stats: [{ label: "Public endpoints", value: "1", tone: "good" }] },
          { label: "App tier", note: "App instances live in private subnets in two AZs. Their security group allows traffic only from the load balancer.", stats: [{ label: "Survives AZ loss", value: "yes", tone: "good" }] },
          { label: "Data tier", note: "Managed Postgres with a standby in the other AZ for automatic failover. Reachable only from the app security group.", stats: [{ label: "DB failover", value: "~60s", tone: "good" }] },
          { label: "Storage + IAM", note: "Apps reach S3 using an IAM role (no keys in code), with KMS encryption at rest. All of this is defined in Terraform.", stats: [{ label: "Static credentials", value: "none", tone: "good" }] },
        ],
      }}
    />
  ),

  // ── Day 4 ───────────────────────────────────────────────
  logging: () => (
    <CompareDemo
      config={{
        title: "The same failure, logged three ways",
        optionLabel: "Style",
        metrics: [{ label: "Searchable" }, { label: "Cross-service correlation" }, { label: "Safe (no secrets / PII)" }],
        options: [
          {
            id: "print",
            label: "console.log",
            scores: [10, 0, 50],
            code: "payment failed\nError: timeout\n    at charge (pay.js:41)",
            verdict: "Which user? Which order? Which request? Unanswerable at 3am.",
            tone: "bad",
          },
          {
            id: "leaky",
            label: "Verbose + leaky",
            scores: [50, 20, 0],
            code: 'charging card 4111 1111 1111 1111 for asha@mail.com token=eyJhbGciOi… → timeout',
            verdict: "Card numbers, emails and tokens in logs are a breach waiting to happen — logs are widely accessible.",
            tone: "bad",
          },
          {
            id: "structured",
            label: "Structured",
            scores: [100, 100, 100],
            code: '{"level":"error","msg":"payment.charge.failed",\n "requestId":"req-7f3a","traceId":"4bf92f…",\n "orderId":9,"userId":7,"provider":"razorpay",\n "durationMs":10002,"error":"timeout","attempt":2}',
            good: ["Query: msg=payment.charge.failed AND provider=razorpay", "requestId links every service's logs"],
            verdict: "Event name + IDs + context as fields. Same requestId in every service.",
            tone: "good",
          },
        ],
      }}
    />
  ),
  "metrics-alerting": () => (
    <EstimatorDemo
      config={{
        title: "SLO and error budget",
        inputs: [
          { id: "slo", label: "Availability SLO", min: 90, max: 99.99, step: 0.01, value: 99.9, format: (v) => `${v.toFixed(2)}%` },
          { id: "rpm", label: "Requests / minute", min: 100, max: 100000, step: 100, value: 5000, format: fmtNum },
          { id: "err", label: "Current error rate (%)", min: 0, max: 5, step: 0.05, value: 0.5, format: (v) => `${v.toFixed(2)}%` },
        ],
        compute: (v) => {
          const budget = (100 - v.slo) / 100;
          const minutes = 30 * 24 * 60 * budget;
          const failedAllowed = v.rpm * 30 * 24 * 60 * budget;
          const burn = budget > 0 ? v.err / 100 / budget : Infinity;
          const daysToExhaust = burn > 0 ? 30 / burn : Infinity;
          return {
            outputs: [
              { label: "Downtime budget / 30d", value: minutes >= 60 ? `${(minutes / 60).toFixed(1)}h` : `${minutes.toFixed(1)} min` },
              { label: "Failed requests allowed", value: fmtNum(Math.round(failedAllowed)) },
              { label: "Burn rate", value: Number.isFinite(burn) ? `${burn.toFixed(1)}×` : "∞", tone: burn > 2 ? "bad" : burn > 1 ? "warn" : "good", hint: Number.isFinite(daysToExhaust) ? `budget gone in ${daysToExhaust.toFixed(1)} days` : "" },
            ],
            note:
              burn > 2
                ? "Page someone: at this burn rate the month's budget is gone in days. Alert on burn rate, not on single error spikes."
                : burn > 1
                  ? "Burning faster than sustainable — open a ticket and slow down risky releases."
                  : "Within budget. Spare budget is permission to ship faster and take more risk.",
            tone: burn > 2 ? "bad" : undefined,
          };
        },
      }}
    />
  ),
  "tracing-incidents": () => <TraceDemo />,

  // ── Day 5 ───────────────────────────────────────────────
  "auth-authz": () => (
    <FlowDemo
      config={{
        title: "GET /applications/88 · recruiter from another company",
        actors: [
          { id: "user", label: "recruiter B" },
          { id: "gw", label: "gateway" },
          { id: "api", label: "applications" },
          { id: "db", label: "DB" },
        ],
        scenarioLabel: "Checks",
        scenarios: [
          {
            id: "authn",
            label: "Authentication only",
            steps: [
              { from: "user", to: "gw", label: "Bearer eyJ… (valid)", note: "Token signature and expiry are valid." },
              { from: "gw", to: "api", label: "user = recruiter-B", note: "Identity verified. Authorization assumed.", tone: "warn" },
              { from: "api", to: "db", label: "SELECT * WHERE id = 88", note: "Loads by ID alone." },
              { from: "api", to: "user", label: "200 · another company's candidate", note: "IDOR: change the number, read anyone's data.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "logged in ≠ allowed. Broken access control is the #1 OWASP risk." },
            stats: [{ label: "Data leaked", value: "yes", tone: "bad" }],
          },
          {
            id: "authz",
            label: "+ Object-level authz",
            steps: [
              { from: "user", to: "gw", label: "Bearer eyJ… (valid)", note: "Authenticated." },
              { from: "gw", to: "api", label: "user = recruiter-B, role = recruiter", note: "Role check passes (RBAC)." },
              { from: "api", to: "db", label: "SELECT … WHERE id=88 AND job.company_id = B", note: "Ownership is part of the query.", tone: "good" },
              { from: "api", to: "user", label: "404 Not Found", note: "Doesn't even reveal that application 88 exists.", tone: "good" },
            ],
            outcome: { tone: "good", text: "every request checks the user may act on this specific object." },
            stats: [{ label: "Data leaked", value: "no", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "app-security": () => (
    <CompareDemo
      config={{
        title: "Controls by layer",
        optionLabel: "Threat",
        metrics: [{ label: "Prevalence" }, { label: "Impact" }, { label: "Cost to prevent", invert: true }],
        options: [
          {
            id: "sqli",
            label: "SQL injection",
            scores: [50, 100, 5],
            code: "// ✗ db.query(`SELECT * FROM users WHERE email = '${email}'`)\n// ✓\ndb.query('SELECT * FROM users WHERE email = $1', [email]);",
            verdict: "Parameterized queries everywhere. Nearly free to prevent, catastrophic to miss.",
            tone: "good",
          },
          {
            id: "secrets",
            label: "Leaked secrets",
            scores: [70, 90, 20],
            code: "✗ .env committed · keys in Docker images · admin IAM for every service\n✓ secret manager · rotation · per-service least-privilege roles",
            verdict: "Assume something leaks eventually; least privilege limits what an attacker can do with it.",
            tone: "warn",
          },
          {
            id: "transit",
            label: "Eavesdropping",
            scores: [30, 80, 10],
            code: "TLS at the edge AND between services (mTLS in a mesh)\nKMS encryption at rest for DB, backups and S3",
            verdict: "Encrypt in transit and at rest by default — managed services make it close to free.",
            tone: "good",
          },
          {
            id: "abuse",
            label: "Credential stuffing",
            scores: [80, 60, 40],
            code: "rate limit per IP + per account · bot detection\nMFA for sensitive actions · audit log: login, role change, export",
            verdict: "Abuse controls plus audit logs: you can't stop what you can't see.",
            tone: "info",
          },
        ],
      }}
    />
  ),
  "architecture-tradeoffs": () => (
    <CompareDemo
      config={{
        title: "ADR-014 · where to run Postgres",
        optionLabel: "Option",
        metrics: [
          { label: "Monthly cost", invert: true },
          { label: "Ops effort", invert: true },
          { label: "Control / tuning" },
          { label: "Time to production" },
        ],
        options: [
          {
            id: "managed",
            label: "Managed (RDS)",
            scores: [65, 15, 50, 95],
            values: ["$1,300", "~2h/month", "most knobs", "days"],
            code: "Status: Accepted\nContext: 4 engineers, no DBA, 99.9% SLO\nDecision: managed Postgres, Multi-AZ\nConsequences: +30% cost; backups, failover, patching handled\nRevisit when: spend > $5k/month or need an unsupported extension",
            verdict: "Chosen: buy reliability with money because engineer time is the scarcest resource.",
            tone: "good",
          },
          {
            id: "self",
            label: "Self-hosted on VMs",
            scores: [45, 90, 100, 30],
            values: ["$1,000", "~10h/month", "everything", "weeks"],
            verdict: "Rejected: saves ~$300/month but costs far more in on-call, backups, upgrades and failover work.",
            tone: "warn",
          },
          {
            id: "serverless",
            label: "Serverless DB",
            scores: [40, 5, 25, 100],
            values: ["$900 (spiky)", "~0", "limited", "hours"],
            verdict: "Considered: great for spiky load, but connection limits and cold starts did not fit steady traffic.",
            tone: "info",
          },
        ],
      }}
    />
  ),
};

export default function Week7Demo({ sectionId }: { sectionId: string }) {
  const render = week7Demos[sectionId];
  return render ? <div>{render()}</div> : null;
}
