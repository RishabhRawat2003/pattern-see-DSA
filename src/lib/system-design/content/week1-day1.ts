import type { SdDay } from "../types";

export const week1Day1: SdDay = {
  slug: "w1-d1-performance-scaling",
  week: 1,
  day: 1,
  title: "Performance and scaling",
  summary:
    "Understand what it means for a system to become slow or overloaded, and the main ways to increase capacity.",
  ready: true,
  outcome:
    "Explain latency vs throughput, choose between vertical and horizontal scaling, and reason about bottlenecks with metrics instead of guessing.",
  sections: [
    {
      id: "latency-throughput",
      title: "Latency vs throughput",
      lead: "Latency is the time taken by one operation; throughput is how many operations a system completes per unit of time. A system can have high throughput but poor individual response times, or low latency at low load.",
      bullets: [
        "Response time = processing time + network time + queueing delay.",
        "Prefer percentiles (p50, p95, p99) over averages — averages hide the slow requests users feel.",
        "RPS / TPS, concurrency, and throughput limits describe how much work the system can finish.",
        "Database queries, external APIs, CPU, memory, and network all push latency up.",
      ],
      example:
        "Measure the p95 latency of a Node.js endpoint while request volume increases. Throughput may still rise while p95 gets worse because of queueing.",
    },
    {
      id: "vertical-horizontal",
      title: "Vertical vs horizontal scaling",
      lead: "Vertical scaling increases the resources of one machine; horizontal scaling adds more machines or instances. Each approach has cost, complexity, and failure implications.",
      bullets: [
        "Vertical: upgrade CPU, RAM, disk, network — simple, but practical limits and diminishing returns.",
        "Horizontal: add app instances behind a load balancer.",
        "Stateless application servers are much easier to scale horizontally.",
        "Shared state, sessions, local files, and in-memory caches become obstacles when you add instances.",
        "Adding app servers does not automatically fix a database bottleneck — reads/writes may still pile up on one DB.",
      ],
      example:
        "Scale Express with multiple instances only after sessions live in Redis (or JWT). Sticky sessions work short-term but reduce flexibility.",
    },
    {
      id: "bottlenecks",
      title: "Bottlenecks and capacity",
      lead: "A bottleneck is the constrained component that limits the performance of the whole system.",
      bullets: [
        "Workloads can be CPU-bound, memory-bound, I/O-bound, or network-bound.",
        "Little's Law (conceptual): concurrency ≈ throughput × time in the system.",
        "Load, stress, spike, and soak tests answer different questions about capacity.",
        "Find bottlenecks with metrics (CPU, queue depth, DB time, error rate) — not intuition alone.",
      ],
      example:
        "If p95 rises while CPU is idle and DB wait time climbs, the bottleneck is I/O / database — more app pods will not help much.",
    },
  ],
  checkpoints: [
    "Define latency and throughput in one sentence each, with an example.",
    "Give one case for vertical scaling and one for horizontal scaling.",
    "Name a bottleneck you cannot fix by only adding more app servers.",
    "Sketch request flow and mark where queueing delay appears under load.",
  ],
  interviewQs: [
    "Your API handles more RPS after a deploy, but users complain it feels slower. What metrics do you look at first?",
    "When would you scale vertically instead of horizontally, and what are the risks?",
    "Why can adding more application instances fail to improve end-to-end latency?",
  ],
};
