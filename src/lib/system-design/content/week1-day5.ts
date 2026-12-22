import type { SdDay } from "../types";

export const week1Day5: SdDay = {
  slug: "w1-d5-estimation-design-thinking",
  week: 1,
  day: 5,
  title: "Estimation and design thinking",
  summary:
    "Estimate traffic, storage, bandwidth and cache capacity before choosing architecture.",
  ready: true,
  outcome:
    "Turn product assumptions into rough RPS, storage, bandwidth, and cache sizing — then treat the numbers as hypotheses to validate with measurements.",
  sections: [
    {
      id: "traffic-estimation",
      title: "Traffic estimation",
      lead: "Convert user activity into average and peak request volume.",
      bullets: [
        "Start from daily active users (DAU) × requests per user / seconds in a day → average RPS.",
        "Apply a peak-to-average ratio (often 2–5×) for busy hours.",
        "Split read/write and hot endpoints — search may dominate a job portal.",
        "Concurrency ≈ RPS × average request duration (Little’s Law intuition).",
      ],
      example:
        "100k DAU × 20 requests/day ≈ 23 avg RPS. With a 3× peak → ~70 RPS. At 200ms latency, peak concurrency ≈ 14.",
    },
    {
      id: "storage-bandwidth",
      title: "Storage and bandwidth estimation",
      lead: "Estimate how much data is created and transferred over time.",
      bullets: [
        "Records per day × average record size = raw daily growth.",
        "Add index (~20–50%) and replication (× replicas) for total disk — not just raw bytes.",
        "Retention, archival, and deletion policies dominate long-term size.",
        "Bandwidth ≈ request volume × average response (or request) size.",
        "Keep units consistent: 1 KB = 1024 B (or use 1000 — say which).",
      ],
      example:
        "50k new job posts/day × 5 KB ≈ 250 MB/day raw. With indexes + 2 replicas over 1 year, plan multi-TB, not 90 GB.",
    },
    {
      id: "cache-capacity",
      title: "Caching and capacity estimates",
      lead: "Use rough calculations to reason about memory and cache hit rates.",
      bullets: [
        "Working set = the frequently accessed subset that should fit in cache for good hits.",
        "Hit ratio and miss rate drive DB load: misses ≈ RPS × (1 − hit ratio).",
        "Estimate memory from entries × (key + value + metadata overhead).",
        "Estimates are approximations — validate with metrics before buying hardware.",
      ],
      example:
        "Hot 100k job cards × 2 KB ≈ 200 MB working set. At 80% hit ratio and 70 RPS, only ~14 RPS hit the DB.",
    },
  ],
  checkpoints: [
    "Estimate avg and peak RPS from DAU and requests/user for a product you know.",
    "Convert daily writes into yearly storage including one replica factor.",
    "Size a cache for a working set and compute miss RPS from a hit ratio.",
    "Say one assumption in your estimate that you would measure in production first.",
  ],
  interviewQs: [
    "How do you estimate QPS for a new feature before you have traffic data?",
    "Why is “raw data size” a bad disk purchase number?",
    "Given RPS and a cache hit ratio, how do you estimate database QPS?",
  ],
};
