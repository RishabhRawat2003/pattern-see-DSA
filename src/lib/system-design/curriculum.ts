import { week1Day1 } from "./content/week1-day1";
import { week1Day2 } from "./content/week1-day2";
import { week1Day3 } from "./content/week1-day3";
import { week1Day4 } from "./content/week1-day4";
import { week1Day5 } from "./content/week1-day5";
import { week2Day1 } from "./content/week2-day1";
import { week2Day2 } from "./content/week2-day2";
import { week2Day3 } from "./content/week2-day3";
import { week2Day4 } from "./content/week2-day4";
import { week2Day5 } from "./content/week2-day5";
import { week3Day1, week3Day2, week3Day3, week3Day4, week3Day5 } from "./content/week3";
import { week4Day1, week4Day2, week4Day3, week4Day4, week4Day5 } from "./content/week4";
import { week5Day1, week5Day2, week5Day3, week5Day4, week5Day5 } from "./content/week5";
import { week6Day1, week6Day2, week6Day3, week6Day4, week6Day5 } from "./content/week6";
import { week7Day1, week7Day2, week7Day3, week7Day4, week7Day5 } from "./content/week7";
import { week8Day1, week8Day2, week8Day3, week8Day4, week8Day5 } from "./content/week8";
import type { SdDay, SdWeek } from "./types";

export const sdWeeks: SdWeek[] = [
  {
    id: 1,
    title: "Core foundations",
    focus: "Scale, availability, consistency, CAP, ACID/BASE and capacity estimates",
    outcome:
      "Build the vocabulary and mental models needed to reason about system behaviour, scale, reliability, data correctness and capacity.",
    days: [
      week1Day1,
      week1Day2,
      week1Day3,
      week1Day4,
      week1Day5,
    ],
  },
  {
    id: 2,
    title: "Networking and API design",
    focus: "How requests travel, APIs communicate, traffic is routed and protected",
    outcome:
      "Understand the full journey of a request, common communication patterns, traffic routing, protection and robust API behaviour.",
    days: [week2Day1, week2Day2, week2Day3, week2Day4, week2Day5],
  },
  {
    id: 3,
    title: "Database system design",
    focus: "Data modelling, indexes, replication, sharding and database selection",
    outcome:
      "Choose, model and scale data stores while understanding query performance, concurrency and operational trade-offs.",
    days: [week3Day1, week3Day2, week3Day3, week3Day4, week3Day5],
  },
  {
    id: 4,
    title: "Caching and storage",
    focus: "Cache patterns, invalidation, Redis, CDN and object storage",
    outcome:
      "Use caches and storage services to reduce latency and database load without compromising correctness or durability.",
    days: [week4Day1, week4Day2, week4Day3, week4Day4, week4Day5],
  },
  {
    id: 5,
    title: "Messaging and async systems",
    focus: "Queues, events, workers, delivery guarantees and back-pressure",
    outcome:
      "Design background processing and event-driven workflows that absorb spikes, retry safely and recover from failures.",
    days: [week5Day1, week5Day2, week5Day3, week5Day4, week5Day5],
  },
  {
    id: 6,
    title: "Distributed systems",
    focus: "Coordination, transactions, resilience and consistency across services",
    outcome:
      "Reason about coordination and correctness when multiple services, databases and workers share one business operation.",
    days: [week6Day1, week6Day2, week6Day3, week6Day4, week6Day5],
  },
  {
    id: 7,
    title: "Architecture and scalability",
    focus: "Service boundaries, deployment, observability and scaling strategy",
    outcome:
      "Combine the previous concepts into a maintainable architecture and learn to deploy, monitor and evolve it.",
    days: [week7Day1, week7Day2, week7Day3, week7Day4, week7Day5],
  },
  {
    id: 8,
    title: "Real-world system design",
    focus: "End-to-end practice: requirements, estimates, architecture, data, APIs and failures",
    outcome:
      "Turn an open-ended product problem into requirements, estimates, architecture, data models, APIs and failure handling.",
    days: [week8Day1, week8Day2, week8Day3, week8Day4, week8Day5],
  },
];

export function allSdDays(): SdDay[] {
  return sdWeeks.flatMap((w) => w.days);
}

export function getSdDay(slug: string): SdDay | undefined {
  return allSdDays().find((d) => d.slug === slug);
}

export function getSdWeek(id: number): SdWeek | undefined {
  return sdWeeks.find((w) => w.id === id);
}

export function getAdjacentDays(slug: string) {
  const days = allSdDays();
  const idx = days.findIndex((d) => d.slug === slug);
  if (idx < 0) return { prev: undefined, next: undefined };
  return {
    prev: idx > 0 ? days[idx - 1] : undefined,
    next: idx < days.length - 1 ? days[idx + 1] : undefined,
  };
}
