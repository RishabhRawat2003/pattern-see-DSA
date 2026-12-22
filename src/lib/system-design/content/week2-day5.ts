import type { SdDay } from "../types";

export const week2Day5: SdDay = {
  slug: "w2-d5-robust-apis",
  week: 2,
  day: 5,
  title: "Robust API behaviour",
  summary:
    "Design APIs that remain safe and predictable under retries, timeouts and large result sets.",
  ready: true,
  outcome:
    "Pick offset or cursor pagination, make write endpoints idempotent, retry with backoff and jitter, and give every network call a deadline.",
  sections: [
    {
      id: "pagination",
      title: "Pagination",
      lead: "Pagination limits response size and lets clients move through large collections.",
      bullets: [
        "Offset/limit is easy but gets slow at large offsets and shifts when rows are inserted or deleted.",
        "Cursor pagination continues after a stable key, so it suits large, changing feeds.",
        "Sort by a stable order with a tie-breaker (createdAt, id) and return an opaque next cursor.",
        "Index the sort and filter fields — in PostgreSQL and MongoDB alike.",
        "Cap page size so no client can request an unbounded response.",
      ],
      example:
        "A new job is posted while a user reads page 1. With OFFSET 10, page 2 repeats the last job of page 1. With a cursor (createdAt, id), nothing repeats.",
    },
    {
      id: "idempotency",
      title: "Idempotency",
      lead: "An idempotent operation can be repeated without changing the result beyond the first successful application.",
      bullets: [
        "HTTP method semantics are a contract; application-level idempotency is something you build.",
        "The client sends an Idempotency-Key with payment or order creation.",
        "Store the key, a request fingerprint, processing state and the response — replay the response on repeats.",
        "Handle two simultaneous requests with the same key (lock or unique insert) and expire old keys.",
        "Payment retries must never create a second charge.",
      ],
      example:
        "The charge succeeds but the response is lost. The app retries with the same key; the server finds it and returns the original 201 instead of charging again.",
    },
    {
      id: "retries-backoff",
      title: "Retries and backoff",
      lead: "Retries recover from transient failures but can amplify an outage if used carelessly.",
      bullets: [
        "Retry only transient errors: timeouts, 502/503/504, connection resets — not 400 or 422.",
        "Exponential backoff with jitter spreads retries out; cap attempts and use a retry budget.",
        "Retry at one layer only — 3 retries at each of 3 layers is 27 calls.",
        "Respect Retry-After; separate network errors from business errors.",
        "A deadline should bound the whole retry process, not each attempt.",
      ],
      example:
        "After a 10-second blip, 1,000 clients retrying every second all hit the recovering service together. With exponential backoff and full jitter the load arrives spread out.",
    },
    {
      id: "timeouts",
      title: "Timeouts and cancellation",
      lead: "Every network operation should have a finite time budget.",
      bullets: [
        "Set connect, TLS, read and overall request deadlines separately.",
        "Pass the remaining deadline to downstream calls so they stop when the caller has given up.",
        "Use AbortController in Node.js to cancel fetch and supported operations.",
        "A timeout does not prove the remote operation failed — it may have completed.",
        "Combine timeouts with idempotency so the follow-up retry is safe.",
      ],
      example:
        "The API has 1s. It spends 300ms in auth, so it calls search with a 700ms budget, not a fresh 1s. If search is still running at 700ms, it is cancelled.",
    },
  ],
  checkpoints: [
    "Explain why offset pagination can show duplicates and how a cursor avoids them.",
    "Describe what an idempotency key table stores and why.",
    "Calculate retry delays for exponential backoff with base 200ms and 4 attempts.",
    "Explain why a timeout does not mean the operation failed.",
  ],
  interviewQs: [
    "How do you make a “create payment” endpoint safe to retry?",
    "Design pagination for an infinite-scroll feed of 50 million posts.",
    "A downstream service recovers from an outage and immediately falls over again. What happened and how do you prevent it?",
  ],
};
