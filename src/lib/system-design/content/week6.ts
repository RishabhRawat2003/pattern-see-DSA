import type { SdDay } from "../types";

export const week6Day1: SdDay = {
  slug: "w6-d1-distributed-transactions",
  week: 6,
  day: 1,
  title: "Distributed transactions",
  summary: "Coordinate changes across services without pretending a network is a local database.",
  ready: true,
  outcome:
    "Explain why one ACID transaction cannot span services, walk through two-phase commit and its blocking problem, and design a saga with compensations.",
  sections: [
    {
      id: "distributed-tx-problem",
      title: "The distributed transaction problem",
      lead: "One ACID transaction cannot naturally span independent services and databases.",
      bullets: [
        "Partial failure: one service commits while another fails.",
        "Network timeouts leave the outcome unknown — did it happen or not?",
        "Separate databases mean separate transaction managers.",
        "Consistency must be designed at the workflow level, not assumed.",
      ],
      example:
        "Order service saves the order, payment succeeds, then inventory times out. Is stock reserved? Nobody knows without a protocol.",
    },
    {
      id: "two-phase-commit",
      title: "Two-phase commit",
      lead: "2PC uses a coordinator to ask participants to prepare, then commit or abort together.",
      bullets: [
        "Phase 1 (prepare): every participant votes yes and promises it can commit.",
        "Phase 2 (commit): if all voted yes, the coordinator tells everyone to commit.",
        "Prepared participants hold locks while waiting for the decision.",
        "If the coordinator dies after prepare, participants are blocked.",
        "Rarely used across microservices because of availability and latency costs.",
      ],
      example:
        "The coordinator crashes after both banks voted yes. Both hold locks on the accounts and cannot commit or abort until it returns.",
    },
    {
      id: "saga-pattern",
      title: "Saga pattern",
      lead: "A saga splits a business transaction into local transactions with compensating actions.",
      bullets: [
        "Choreography: services react to each other's events. Orchestration: a central coordinator sends commands.",
        "Each step commits locally; on failure, earlier steps are undone with compensations.",
        "Compensations are business actions (refund, release), not database rollbacks.",
        "Store saga state so it can resume after crashes.",
        "Intermediate states are visible: an order may be “pending” for a while.",
      ],
      example:
        "Create order → charge payment → reserve stock fails → refund payment → cancel order. Every step and compensation is idempotent.",
    },
  ],
  checkpoints: [
    "Explain partial failure with a three-service example.",
    "Walk through 2PC and its blocking failure.",
    "Design a saga with a compensation for each step.",
    "Compare choreography and orchestration.",
  ],
  interviewQs: [
    "How do you keep order, payment and inventory consistent across services?",
    "Why don't microservices use two-phase commit?",
    "A compensation itself fails. What then?",
  ],
};

export const week6Day2: SdDay = {
  slug: "w6-d2-resilience",
  week: 6,
  day: 2,
  title: "Resilience patterns",
  summary: "Prevent one failing dependency from taking down the entire system.",
  ready: true,
  outcome:
    "Set timeout budgets across a call chain, explain the circuit breaker states, and isolate dependencies with bulkheads and load shedding.",
  sections: [
    {
      id: "resilience-timeouts",
      title: "Timeouts and retries revisited",
      lead: "Every remote call needs a time limit and a failure plan.",
      bullets: [
        "Connection, request and overall deadlines.",
        "Retry only idempotent or deduplicated operations.",
        "Retry budgets cap retries as a share of traffic.",
        "Deadline propagation: downstream calls get the remaining time, not a fresh timeout.",
        "Retries at every layer multiply: 3 layers × 3 attempts = 27 calls.",
      ],
      example:
        "The gateway has a 2s budget. After 1.4s in the order service, the payment call gets 600ms — not its own 5s default.",
    },
    {
      id: "circuit-breaker",
      title: "Circuit breaker",
      lead: "A circuit breaker stops repeated calls to a dependency that is likely to fail.",
      bullets: [
        "Closed: calls flow; failures are counted.",
        "Open: calls fail fast without touching the dependency.",
        "Half-open: after a cooldown, a few trial calls test recovery.",
        "Thresholds use error rate or slow-call rate over a window.",
        "Pair with fallbacks: cached data, defaults or a degraded feature.",
      ],
      example:
        "The recommendations service is down. The breaker opens; product pages render without recommendations in 50ms instead of hanging 5s each.",
    },
    {
      id: "bulkheads",
      title: "Bulkheads and load shedding",
      lead: "Isolate resources so failures and overload stay contained.",
      bullets: [
        "Separate connection pools, worker pools or queues per dependency.",
        "Per-tenant and per-feature limits stop one noisy user from hurting everyone.",
        "Reject low-priority work during overload.",
        "Graceful degradation keeps core features working.",
        "Health checks and readiness signals keep traffic off struggling instances.",
      ],
      example:
        "A slow PDF service exhausts the shared 50-thread pool, so login also hangs. With bulkheads the PDF pool fills while login keeps its own threads.",
    },
  ],
  checkpoints: [
    "Compute the retry amplification of nested retries.",
    "Explain deadline propagation.",
    "Draw the circuit breaker state machine.",
    "Explain how bulkheads stop a cascading failure.",
  ],
  interviewQs: [
    "One slow dependency took down your whole API. How do you prevent it?",
    "Explain the circuit breaker pattern and how you'd tune it.",
    "What would you shed first under overload?",
  ],
};

export const week6Day3: SdDay = {
  slug: "w6-d3-coordination",
  week: 6,
  day: 3,
  title: "Coordination and service discovery",
  summary: "Understand how distributed components find each other and avoid conflicting work.",
  ready: true,
  outcome:
    "Explain client-side and server-side discovery, describe leader election with leases, and use fencing tokens so a stale lock holder cannot corrupt data.",
  sections: [
    {
      id: "service-discovery",
      title: "Service discovery",
      lead: "Service discovery maps service names to healthy network locations.",
      bullets: [
        "DNS-based discovery: the name resolves to current addresses.",
        "Client-side discovery: the client queries a registry and load-balances itself.",
        "Server-side discovery: a load balancer or mesh routes on the client's behalf.",
        "Health checks and registration decide which instances are listed.",
        "Kubernetes Services and Consul are common implementations.",
      ],
      example:
        "In Kubernetes, calling http://payments resolves to a stable virtual IP that routes only to ready payment pods.",
    },
    {
      id: "leader-election",
      title: "Leader election",
      lead: "Leader election chooses one node to perform a responsibility at a time.",
      bullets: [
        "Use cases: scheduled jobs, partition ownership, primary database role.",
        "Leases and heartbeats: a leader holds a time-limited lease it must renew.",
        "Network partitions can produce two nodes that each believe they lead.",
        "Consensus systems (Raft in etcd, ZooKeeper) provide reliable coordination.",
        "Never rely on timing alone for correctness.",
      ],
      example:
        "Three scheduler pods run; only the lease holder triggers the nightly payroll job, so it runs once instead of three times.",
    },
    {
      id: "distributed-locks",
      title: "Distributed locks",
      lead: "Distributed locks coordinate access to shared resources, but have subtle failure modes.",
      bullets: [
        "Lock ownership, a TTL and safe release (only the owner may release).",
        "A process paused by GC can wake up after its lock expired, still thinking it holds it.",
        "Fencing tokens: every lock grant gets an increasing number the storage checks.",
        "Prefer database constraints or idempotency when they solve the problem.",
        "Avoid locks for high-throughput hot paths.",
      ],
      example:
        "Client 1 gets token 33, pauses, and its lock expires. Client 2 gets token 34 and writes. Client 1 wakes and writes with 33 — storage rejects it.",
    },
  ],
  checkpoints: [
    "Compare client-side and server-side discovery.",
    "Explain how leases prevent permanent dead leaders.",
    "Explain split brain in leader election.",
    "Explain fencing tokens with a GC-pause example.",
  ],
  interviewQs: [
    "How do you make sure a cron job runs only once across 5 instances?",
    "Is a Redis lock safe enough for payments?",
    "How do services find each other in Kubernetes?",
  ],
};

export const week6Day4: SdDay = {
  slug: "w6-d4-consistency-ordering",
  week: 6,
  day: 4,
  title: "Consistency, idempotency and ordering",
  summary: "Build systems that remain correct when events are delayed, duplicated or reordered.",
  ready: true,
  outcome:
    "Explain how replicas converge, design an idempotent consumer with a dedup store, and order events without trusting wall clocks.",
  sections: [
    {
      id: "eventual-consistency",
      title: "Eventual consistency",
      lead: "Replicas or services may temporarily disagree but converge when updates stop.",
      bullets: [
        "Staleness windows: how long can replicas disagree?",
        "Read-your-writes, monotonic reads and session guarantees.",
        "Conflict resolution: last-writer-wins, merge, or ask the user.",
        "Reconciliation jobs repair drift that slipped through.",
        "Communicate eventual states in the UI (“processing…”).",
      ],
      example:
        "A user edits their name on a phone and a laptop offline. When both sync, last-writer-wins silently drops one edit.",
    },
    {
      id: "idempotent-processing",
      title: "Idempotent processing and deduplication",
      lead: "Duplicates are normal in distributed systems and must be harmless.",
      bullets: [
        "Use stable event IDs, request IDs or business keys.",
        "Store processed IDs in a dedup table with a unique constraint.",
        "Record the ID in the same transaction as the side effect.",
        "Natural idempotency: SET status = 'paid' is safe to repeat; balance = balance + 10 is not.",
        "Retain dedup records for at least the redelivery window.",
      ],
      example:
        "INSERT INTO processed_events(event_id) in the same transaction as the balance update: a duplicate hits the unique constraint and the whole thing rolls back.",
    },
    {
      id: "clocks-ordering",
      title: "Clocks and ordering",
      lead: "Physical clocks across machines are not a perfect source of event order.",
      bullets: [
        "Clock skew between machines can be tens or hundreds of milliseconds.",
        "Lamport clocks give a logical order consistent with causality.",
        "Version numbers on records detect out-of-order or concurrent updates.",
        "Per-key ordering (Kafka partitions) is usually what you actually need.",
        "Design consumers to ignore events older than what they have already applied.",
      ],
      example:
        "Server B's clock is 300ms behind. Its later update gets an earlier timestamp, so last-writer-wins keeps the older value.",
    },
  ],
  checkpoints: [
    "Explain read-your-writes and monotonic reads.",
    "Design a dedup table and transaction for a consumer.",
    "Explain why timestamps can order events wrongly.",
    "Use version numbers to drop stale events.",
  ],
  interviewQs: [
    "Your consumer processed the same event twice and double-credited a wallet. Fix it.",
    "How do you order events across servers?",
    "When is eventual consistency unacceptable?",
  ],
};

export const week6Day5: SdDay = {
  slug: "w6-d5-design-review",
  week: 6,
  day: 5,
  title: "Distributed system design review",
  summary: "Apply the week's patterns to a realistic distributed workflow.",
  ready: true,
  outcome:
    "Run a failure analysis on a workflow, choose consistency per operation, and present an order or payroll design with its trade-offs.",
  sections: [
    {
      id: "failure-analysis",
      title: "Failure analysis",
      lead: "Map what can fail at each step and how the system detects and recovers.",
      bullets: [
        "Service crash, timeout, duplicate request, stale read, queue backlog and partial failure.",
        "Detection: errors, timeouts, health checks, reconciliation.",
        "Recovery: retry, compensate, alert, manual repair.",
        "User-visible behaviour during each failure.",
        "Name what data could be lost or duplicated.",
      ],
      example:
        "For each payroll step ask: what if it runs twice? what if it never runs? what if it runs late? Each answer needs a mechanism.",
    },
    {
      id: "consistency-choices",
      title: "Consistency choices",
      lead: "Decide which operations need strong guarantees and which can be eventually consistent.",
      bullets: [
        "Payments and balances: strong consistency and idempotency.",
        "Notifications: at-least-once with deduplication.",
        "Search indexes: eventually consistent from events.",
        "Analytics: delayed processing is acceptable.",
        "Document the expected staleness for every read path.",
      ],
      example:
        "A salary payment must never be lost or doubled; the “payslip ready” email can arrive a minute late, and search can lag by seconds.",
    },
    {
      id: "order-payroll-exercise",
      title: "Order or payroll exercise",
      lead: "Design an order or payroll workflow using services, queues, idempotency and compensating actions.",
      bullets: [
        "Draw the service boundaries and the data each owns.",
        "Show sync calls, async events and where the saga lives.",
        "Add idempotency keys, retries, a DLQ and an outbox.",
        "Describe failure recovery and monitoring.",
        "Present the trade-offs and the alternatives you rejected.",
      ],
      example:
        "Payroll run 2026-12: the orchestrator calculates, approves, pays each employee with key run-2026-12:emp-42, and emails payslips from events.",
    },
  ],
  checkpoints: [
    "Write a failure table for a three-step workflow.",
    "Assign a consistency level to five operations with reasons.",
    "Place an outbox and a DLQ in your design.",
    "Explain one alternative you rejected and why.",
  ],
  interviewQs: [
    "Design an order checkout across order, payment and inventory services.",
    "Design a monthly payroll run that never pays anyone twice.",
    "Walk me through what happens when the payment service is down for 10 minutes.",
  ],
};
