import type { SdDay } from "../types";

export const week2Day4: SdDay = {
  slug: "w2-d4-rate-limiting",
  week: 2,
  day: 4,
  title: "Rate limiting and traffic protection",
  summary:
    "Protect services from accidental spikes, abusive clients and unfair resource use.",
  ready: true,
  outcome:
    "Choose what to rate limit by, compare the five classic algorithms, and implement a correct distributed limiter on Redis with a sensible failure policy.",
  sections: [
    {
      id: "rate-limit-basics",
      title: "Rate limiting fundamentals",
      lead: "Rate limiting controls how many operations a client can perform during a period.",
      bullets: [
        "Limit by IP, user, API key, tenant or endpoint — the key decides who shares a budget.",
        "Reject with HTTP 429 Too Many Requests and a Retry-After header.",
        "Separate a short burst limit from a sustained limit (e.g. 20/second and 1000/hour).",
        "Rate limits protect the system; quotas and credits are product and billing decisions.",
      ],
      example:
        "Limiting login by IP blocks a whole office behind one NAT. Limiting by IP + username stops credential stuffing without locking out colleagues.",
    },
    {
      id: "rate-limit-algorithms",
      title: "Rate-limiting algorithms",
      lead: "Different algorithms trade simplicity, accuracy, burst tolerance and memory use.",
      bullets: [
        "Fixed window: one counter per time bucket — simple, but allows double bursts at the boundary.",
        "Sliding log: stores every timestamp — exact, but memory grows with traffic.",
        "Sliding window counter: weights the previous window's count — close to exact with two counters.",
        "Token bucket: tokens refill steadily; allows controlled bursts up to the bucket size.",
        "Leaky bucket: queues work and drains it at a constant rate — smooth output, added delay.",
      ],
      example:
        "With 5 requests per 10s, a fixed window lets a client send 5 at 0:09 and 5 more at 0:10 — 10 requests in one second.",
    },
    {
      id: "distributed-rate-limit",
      title: "Distributed rate limiting with Redis",
      lead: "Multiple application instances need shared counters, or each instance enforces its own separate limit.",
      bullets: [
        "Use atomic INCR with EXPIRE so all instances share one counter per key and window.",
        "Separate GET-then-SET calls race: two instances both read 4 and both allow the request.",
        "A Lua script runs check-and-update atomically inside Redis.",
        "If Redis is down: fail open (allow) for low-risk reads, fail closed (deny) for expensive or abusable endpoints.",
        "Protect expensive endpoints (search, export, login) more strictly than cheap reads.",
      ],
      example:
        "Three API instances each keep an in-memory limit of 100/min, so a client spread across them actually gets 300/min.",
    },
  ],
  checkpoints: [
    "Choose a rate-limit key for login, public search and a paid API, and explain why.",
    "Show the fixed-window boundary burst with a concrete timeline.",
    "Explain how a token bucket allows bursts but still limits the average rate.",
    "Explain why INCR-then-check in Redis is safe but GET-then-SET is not.",
  ],
  interviewQs: [
    "Design a rate limiter for an API running on 20 instances.",
    "Token bucket or sliding window — how do you decide?",
    "Redis is down. Does your rate limiter allow or block traffic?",
  ],
};
