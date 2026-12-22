import type { SdDay } from "../types";

export const week1Day3: SdDay = {
  slug: "w1-d3-statelessness-cap-consistency",
  week: 1,
  day: 3,
  title: "Statelessness, CAP and consistency",
  summary:
    "Understand state placement and the trade-offs that appear when data is distributed.",
  ready: true,
  outcome:
    "Explain where session and business state should live, reason about CAP choices during a partition, and pick consistency models based on business impact.",
  sections: [
    {
      id: "stateless-stateful",
      title: "Stateless vs stateful services",
      lead: "A stateless server does not need local session state to process the next request; a stateful component retains information across operations.",
      bullets: [
        "HTTP request/response fits stateless app servers — any instance can handle the next call.",
        "In-memory sessions bind a user to one box; a shared store like Redis lets any instance continue the session.",
        "Sticky sessions paper over local state but reduce flexibility and complicate failover.",
        "Durable business state belongs in databases, object storage, or event logs — not app RAM.",
      ],
      example:
        "Scale multiple Express instances without losing logins by moving sessions to Redis (or using JWTs) instead of process memory.",
    },
    {
      id: "cap-theorem",
      title: "CAP theorem",
      lead: "During a network partition, a distributed data system must trade off strong consistency and availability for the affected operation. CAP is not a permanent menu of “pick any two.”",
      bullets: [
        "Consistency (C): every read sees the latest successful write, under the model’s assumptions.",
        "Availability (A): every request to a non-failing node gets a response.",
        "Partition tolerance (P): the system keeps operating despite nodes losing communication.",
        "CP-style: reject or delay some ops to protect correctness (seat booking, payments).",
        "AP-style: accept ops and reconcile later (approximate likes, some social feeds).",
        "Real systems choose per operation and often offer tunable consistency.",
      ],
      example:
        "If two replicas cannot talk, a booking service may refuse a seat write (CP) while a like counter still increments locally and merges later (AP).",
    },
    {
      id: "consistency-models",
      title: "Consistency models",
      lead: "Consistency describes when updates become visible to readers across replicas or services.",
      bullets: [
        "Strong / linearizable: reads see the latest committed write as if there were one copy.",
        "Eventual consistency: replicas converge; stale reads are possible for a while.",
        "Read-after-write, monotonic reads, and causal consistency are useful intermediate guarantees.",
        "Replica lag can surprise a user who updates a profile then immediately reads an old value.",
        "Choose the model from business impact — money and inventory ≠ view counts.",
      ],
      example:
        "After saving a bio, route the user’s next read to the primary (or wait for sync) so they don’t see the old profile — a classic read-after-write fix.",
    },
  ],
  checkpoints: [
    "Explain why in-memory sessions break horizontal scaling, and name one fix.",
    "During a partition, describe one CP choice and one AP choice with examples.",
    "Give a case where eventual consistency is fine and one where it is not.",
    "Sketch where session state vs durable business state should live in a Node app.",
  ],
  interviewQs: [
    "How would you run multiple Express instances without dropping user sessions?",
    "What does CAP actually force you to choose when the network splits?",
    "A user updates their profile and still sees the old data. What consistency issue is that, and how do you fix it?",
  ],
};
