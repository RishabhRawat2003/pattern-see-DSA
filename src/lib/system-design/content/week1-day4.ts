import type { SdDay } from "../types";

export const week1Day4: SdDay = {
  slug: "w1-d4-database-transactions",
  week: 1,
  day: 4,
  title: "Database transactions and data guarantees",
  summary:
    "How databases preserve correctness and when systems relax guarantees.",
  ready: true,
  outcome:
    "Explain ACID with a money-transfer example, reason about isolation anomalies, and know when BASE-style eventual updates are acceptable across services.",
  sections: [
    {
      id: "acid-transactions",
      title: "ACID transactions",
      lead: "ACID describes transaction properties used to preserve reliable database operations.",
      bullets: [
        "Atomicity: all operations in a transaction happen, or none do.",
        "Consistency: transactions leave the database satisfying its constraints (balances ≥ 0, FKs, uniques).",
        "Isolation: concurrent transactions only interfere within the chosen isolation level.",
        "Durability: once committed, data survives the failures the DB claims to cover (crash, power loss).",
        "Use commit / rollback deliberately — keep transactions short.",
      ],
      example:
        "Transfer ₹500: debit A and credit B in one transaction. If credit fails, rollback so A is not left poorer with B unchanged.",
    },
    {
      id: "isolation-anomalies",
      title: "Isolation levels and anomalies",
      lead: "Concurrent transactions can observe or create anomalies depending on the isolation level.",
      bullets: [
        "Anomalies: dirty reads, non-repeatable reads, phantom reads, and lost updates.",
        "Levels (high level): read committed, repeatable read, serializable — stricter = safer and often slower.",
        "Optimistic concurrency: detect conflicts at commit; pessimistic: lock rows early.",
        "Row locks and deadlocks appear when transactions hold resources too long.",
        "Never call external APIs inside an open DB transaction — hold locks while waiting on the network.",
      ],
      example:
        "Two tabs both read balance 1000 and set it to 1000−100. Without proper isolation or versioning, one debit is lost.",
    },
    {
      id: "base-eventual",
      title: "BASE and eventual consistency",
      lead: "BASE is a broad approach for highly available distributed systems where temporary inconsistency can be acceptable.",
      bullets: [
        "Basically Available, Soft state, Eventual consistency — conceptual labels, not a strict checklist.",
        "Contrast ACID single-database commits with async updates across services.",
        "Fits search index updates, analytics counters, and notification delivery.",
        "Show users pending / processing states so soft state does not feel like a bug.",
      ],
      example:
        "Checkout commits the order in Postgres (ACID). Search indexing and email go async — the UI shows “processing” until they catch up.",
    },
  ],
  checkpoints: [
    "Walk through a money transfer and name which ACID property each step relies on.",
    "Describe a lost update and one way to prevent it.",
    "Give one workflow that should stay ACID and one that can be BASE/async.",
    "Explain why long transactions that call HTTP APIs are dangerous.",
  ],
  interviewQs: [
    "What does atomicity guarantee in a multi-row money transfer?",
    "Two requests update the same row after both read it. What anomaly is that, and how do you fix it?",
    "When would you prefer eventual consistency over a distributed transaction?",
  ],
};
