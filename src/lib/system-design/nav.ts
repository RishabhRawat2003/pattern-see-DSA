// Lightweight week index for navigation (Header/Footer). Kept separate from
// curriculum.ts so client components don't bundle every week's content.
// Keep `first` in sync with each week's Day 1 slug in content/.

export type SdNavWeek = { id: number; short: string; first: string };

export const sdNavWeeks: SdNavWeek[] = [
  { id: 1, short: "Foundations", first: "w1-d1-performance-scaling" },
  { id: 2, short: "Networking & APIs", first: "w2-d1-internet-transport" },
  { id: 3, short: "Databases", first: "w3-d1-sql-vs-nosql" },
  { id: 4, short: "Caching & storage", first: "w4-d1-caching-redis" },
  { id: 5, short: "Messaging", first: "w5-d1-queues-workers" },
  { id: 6, short: "Distributed systems", first: "w6-d1-distributed-transactions" },
  { id: 7, short: "Architecture", first: "w7-d1-monolith-microservices" },
  { id: 8, short: "Design practice", first: "w8-d1-design-framework" },
];
