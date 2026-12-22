import type { SdDay } from "../types";

export const week1Day2: SdDay = {
  slug: "w1-d2-availability-reliability",
  week: 1,
  day: 2,
  title: "Availability, reliability and fault tolerance",
  summary:
    "Learn how systems continue to serve users when components fail.",
  ready: true,
  outcome:
    "Distinguish availability from reliability, reason about SLIs/SLOs and downtime budgets, design for redundancy and failover, and explain cascading failures vs isolation patterns.",
  sections: [
    {
      id: "availability-reliability",
      title: "Availability and reliability",
      lead: "Availability measures whether a service is usable when requested; reliability concerns correct operation over time. They are related but not identical.",
      bullets: [
        "Uptime percentages imply downtime budgets — 99% ≈ 3.65 days/year; 99.9% ≈ 8.7 hours; 99.99% ≈ 52 minutes.",
        "SLI = what you measure; SLO = the target; SLA = the contractual promise (often looser than the SLO).",
        "Common SLIs: error rate, latency percentiles, successful request rate, and data freshness.",
        "Planned maintenance still burns the budget unless you design zero-downtime deploys.",
      ],
      example:
        "An API SLO of 99.9% availability over 30 days allows ~43 minutes of downtime. A two-hour outage already blows the month.",
    },
    {
      id: "fault-tolerance-redundancy",
      title: "Fault tolerance and redundancy",
      lead: "Fault tolerance is the ability to continue operating despite failures, often by adding redundancy and graceful degradation.",
      bullets: [
        "Hunt single points of failure and failure domains (one host, one AZ, one database primary).",
        "Redundant app instances, multi-AZ deploy, and database replicas buy survival when one piece dies.",
        "Health checks + failover decide how fast traffic leaves a sick instance (affects RTO).",
        "Graceful degradation: keep login and core reads when recommendations or search are down.",
        "Backups matter only if restore is tested — RPO is acceptable data loss; RTO is acceptable recovery time.",
      ],
      example:
        "Two Express instances behind a load balancer: when one fails health checks, traffic shifts to the healthy instance within seconds.",
    },
    {
      id: "failure-modes",
      title: "Failure modes",
      lead: "Failures can be partial, intermittent, or cascading rather than a simple total outage.",
      bullets: [
        "Modes include process crash, host failure, network partition, dependency outage, and disk exhaustion.",
        "Cascading failures often start with retries hammering an overloaded dependency until everything melts.",
        "Bulkheads, isolation, load shedding, and bounded queues contain blast radius.",
        "A timeout is safer than waiting forever — fail fast, then back off.",
      ],
      example:
        "If every API retry storms a slow payment service with no timeout, the API thread pool fills and healthy endpoints start timing out too.",
    },
  ],
  checkpoints: [
    "Explain availability vs reliability with one concrete example each.",
    "Convert 99.9% monthly availability into an approximate downtime budget.",
    "Name one single point of failure in a typical Node + Postgres app and how you would remove it.",
    "Describe how retries without timeouts can cause a cascading failure.",
  ],
  interviewQs: [
    "What is the difference between an SLI, an SLO, and an SLA?",
    "How would you design an API tier so one crashed instance does not take the product offline?",
    "A dependency is slow. Do you wait, retry, or fail fast — and what protects the rest of the system?",
  ],
};
