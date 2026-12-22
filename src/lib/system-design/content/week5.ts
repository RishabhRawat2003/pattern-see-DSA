import type { SdDay } from "../types";

export const week5Day1: SdDay = {
  slug: "w5-d1-queues-workers",
  week: 5,
  day: 1,
  title: "Queues and background workers",
  summary: "Move slow, retryable or bursty work out of the request path.",
  ready: true,
  outcome:
    "Decide when work belongs in a queue, explain producers, consumers and acknowledgements, and design workers that survive crashes and duplicate jobs.",
  sections: [
    {
      id: "sync-vs-async",
      title: "Synchronous vs asynchronous processing",
      lead: "Synchronous work blocks the caller; asynchronous work is accepted now and completed later.",
      bullets: [
        "Request-response vs fire-and-forget vs job submission with a status to poll.",
        "Return 202 Accepted with a job ID for long-running work.",
        "Async smooths traffic bursts and isolates slow dependencies from the user.",
        "Async adds delay, eventual completion and more failure states to handle.",
      ],
      example:
        "Generating a PDF report takes 20 seconds. The API returns 202 with jobId in 30ms; the UI polls /jobs/:id until it is done.",
    },
    {
      id: "queue-fundamentals",
      title: "Message queue fundamentals",
      lead: "A queue stores messages until consumers process them.",
      bullets: [
        "Producer, broker, queue, consumer, message and acknowledgement.",
        "Point-to-point (one consumer gets each message) vs publish/subscribe (every subscriber gets it).",
        "Ordering, delivery attempts, retries and dead-letter queues.",
        "Queue depth and message age are the key health signals.",
      ],
      example:
        "An upload service publishes resume.uploaded. A parser consumes it, extracts skills, and acknowledges only after saving results.",
    },
    {
      id: "worker-design",
      title: "Worker design",
      lead: "Workers must be safe to restart, scale and retry.",
      bullets: [
        "Set concurrency per worker, and timeouts per job.",
        "Make handlers idempotent: the same job may run twice.",
        "Shut down gracefully: stop pulling, finish in-flight jobs, then exit.",
        "Persist progress for long tasks so a restart resumes instead of redoing.",
        "Separate queues for different priorities and resource needs.",
      ],
      example:
        "A deploy sends SIGTERM. A graceful worker stops fetching, finishes its 3 in-flight jobs within 30s, then exits — nothing is lost or half-done.",
    },
  ],
  checkpoints: [
    "Name three tasks that belong in a queue and one that must not.",
    "Explain 202 Accepted plus a status endpoint.",
    "Explain queue depth and message age as health signals.",
    "Describe graceful shutdown for a worker.",
  ],
  interviewQs: [
    "Sending a welcome email makes signup slow. How do you fix it?",
    "How do you scale workers, and what limits how far you can scale them?",
    "A worker crashes halfway through a job. What happens to that job?",
  ],
};

export const week5Day2: SdDay = {
  slug: "w5-d2-rabbitmq-kafka-bullmq",
  week: 5,
  day: 2,
  title: "RabbitMQ, Kafka and BullMQ",
  summary: "Understand the different abstractions behind common messaging tools.",
  ready: true,
  outcome:
    "Explain exchanges and routing in RabbitMQ, partitions and consumer groups in Kafka, and when a Redis-backed BullMQ queue is enough.",
  sections: [
    {
      id: "rabbitmq",
      title: "RabbitMQ",
      lead: "RabbitMQ is a message broker that routes messages through exchanges to queues.",
      bullets: [
        "Direct, topic, fanout and headers exchanges decide which queues get a message.",
        "Bindings and routing keys connect exchanges to queues.",
        "Consumer acknowledgements, prefetch limits and redelivery.",
        "Durable queues plus persistent messages survive a broker restart.",
        "Good for task distribution and flexible routing.",
      ],
      example:
        "Routing key job.created.pune on a topic exchange reaches a queue bound to job.created.* and another bound to *.*.pune.",
    },
    {
      id: "kafka",
      title: "Kafka",
      lead: "Kafka is a distributed, append-only event log organized into topics and partitions.",
      bullets: [
        "Producers write to partitions; the message key decides the partition.",
        "Order is guaranteed only within a partition.",
        "Each consumer group gets every message; within a group each partition has one consumer.",
        "Consumers track offsets, so events can be replayed from any point.",
        "Retention keeps events for days or forever, independent of consumption.",
      ],
      example:
        "Keying events by userId keeps each user's events in order. More consumers than partitions leaves the extra consumers idle.",
    },
    {
      id: "bullmq",
      title: "BullMQ and tool comparison",
      lead: "BullMQ is a Redis-backed job queue commonly used in Node.js applications.",
      bullets: [
        "Jobs, workers, delayed jobs, repeatable (cron) jobs, priorities and retries with backoff.",
        "Track progress and completed or failed jobs with built-in events.",
        "Redis memory and persistence limit how much you can queue.",
        "Choose BullMQ for app jobs, RabbitMQ for routing, Kafka for event streams and replay.",
        "Consider operational complexity before adopting a distributed platform.",
      ],
      example:
        "A Node app already running Redis needs email sends and nightly reports — BullMQ fits with no new infrastructure.",
    },
  ],
  checkpoints: [
    "Explain a topic exchange with routing keys.",
    "Explain why Kafka ordering is per partition.",
    "Explain what happens with 6 consumers on a 4-partition topic.",
    "Pick a tool for app jobs, routing and event replay.",
  ],
  interviewQs: [
    "Kafka or RabbitMQ — how do you decide?",
    "How do you keep all events for one order in sequence in Kafka?",
    "When is a Redis-backed queue not enough?",
  ],
};

export const week5Day3: SdDay = {
  slug: "w5-d3-delivery-guarantees",
  week: 5,
  day: 3,
  title: "Delivery guarantees and failure handling",
  summary: "Design consumers that remain correct under duplicates, crashes and poison messages.",
  ready: true,
  outcome:
    "Explain at-most-once, at-least-once and effectively-once processing, place the acknowledgement correctly, and route poison messages to a dead-letter queue.",
  sections: [
    {
      id: "delivery-semantics",
      title: "Delivery semantics",
      lead: "Messaging systems define what can happen when components fail.",
      bullets: [
        "At-most-once: may lose messages, never duplicates.",
        "At-least-once: never loses, may deliver duplicates — the common default.",
        "Exactly-once is usually limited to a specific system boundary.",
        "Idempotent consumers plus deduplication give effectively-once results.",
      ],
      example:
        "A consumer charges a card, then crashes before acking. The broker redelivers; without an idempotency check the customer is charged twice.",
    },
    {
      id: "ack-visibility",
      title: "Acknowledgements and visibility",
      lead: "A message is complete only after the consumer confirms processing.",
      bullets: [
        "Ack after the side effects succeed, never before.",
        "A visibility timeout hides a message while it is being processed (SQS).",
        "Nack and requeue, or reject to a dead-letter queue.",
        "Prefetch limits how many unacked messages one consumer holds.",
        "Long tasks need heartbeats or a longer timeout, or they will be redelivered mid-work.",
      ],
      example:
        "A job takes 90s but the visibility timeout is 30s, so a second worker starts the same job. Extend the timeout or heartbeat.",
    },
    {
      id: "dead-letter",
      title: "Dead-letter queues and poison messages",
      lead: "Some messages keep failing and must be isolated from normal processing.",
      bullets: [
        "Set a maximum attempt count; then move the message to a DLQ.",
        "Store the error reason and context with the failed message.",
        "Alert on DLQ growth — it is a signal, not a trash can.",
        "Provide a safe replay process after fixing the bug.",
        "Separate transient errors (retry) from permanent ones (DLQ immediately).",
      ],
      example:
        "A resume PDF is malformed and crashes the parser every time. Without a DLQ it is retried forever and blocks the queue.",
    },
  ],
  checkpoints: [
    "Explain the three delivery semantics and their trade-offs.",
    "Say where the ack goes relative to side effects.",
    "Explain visibility timeouts and why long jobs need heartbeats.",
    "Design a DLQ policy with alerts and replay.",
  ],
  interviewQs: [
    "Can you build exactly-once delivery? What do you do instead?",
    "Your payment consumer charged someone twice. Why, and how do you fix it?",
    "A bad message is blocking your queue. What do you do?",
  ],
};

export const week5Day4: SdDay = {
  slug: "w5-d4-event-driven",
  week: 5,
  day: 4,
  title: "Event-driven architecture",
  summary: "Use events to decouple services while keeping data changes reliable.",
  ready: true,
  outcome:
    "Tell events from commands, design event payloads and versions, and publish events reliably with the transactional outbox.",
  sections: [
    {
      id: "events-commands",
      title: "Events vs commands",
      lead: "A command asks for an action; an event records that something already happened.",
      bullets: [
        "Commands: imperative, one handler, can be rejected (SendEmail).",
        "Events: past tense, many subscribers, cannot be rejected (OrderPlaced).",
        "Name events in the past tense; include IDs, a timestamp and a schema version.",
        "Thin events carry IDs; fat events carry state so consumers need no callback.",
        "Versioning and backward compatibility let producers evolve safely.",
      ],
      example:
        "JobPublished { jobId, companyId, publishedAt, version: 2 } can feed search indexing, notifications and analytics without the job service knowing them.",
    },
    {
      id: "pubsub",
      title: "Publish/subscribe",
      lead: "Pub/sub lets multiple independent consumers react to the same event.",
      bullets: [
        "Fan-out to many subscribers, each with its own queue or consumer group.",
        "Loose coupling between producers and consumers.",
        "Consumers must tolerate events arriving late, duplicated or out of order.",
        "Hidden workflows are a risk: nobody can see the whole process.",
        "Event catalogs and ownership help teams find and trust events.",
      ],
      example:
        "Adding a new “send weekly digest” feature means a new subscriber to JobPublished — the job service does not change.",
    },
    {
      id: "outbox",
      title: "Transactional outbox",
      lead: "The outbox pattern avoids losing events when database writes and message publishing are separate.",
      bullets: [
        "Writing to the DB and publishing to the broker are two systems — one can fail.",
        "Write the business row and an outbox row in one database transaction.",
        "A relay process reads the outbox and publishes, marking rows as sent.",
        "Consumers must still handle duplicates (the relay may publish twice).",
        "Change data capture (CDC) can stream the outbox from the DB log.",
      ],
      example:
        "The order is committed, then the broker call times out: no OrderPlaced event, so no email and no stock reservation. The outbox makes the event part of the commit.",
    },
  ],
  checkpoints: [
    "Classify five messages as events or commands.",
    "Design a versioned event payload.",
    "Explain the dual-write problem.",
    "Draw the outbox flow with a relay.",
  ],
  interviewQs: [
    "How do you make sure an event is published if and only if the DB write commits?",
    "What are the downsides of event-driven architecture?",
    "How do you change an event schema without breaking consumers?",
  ],
};

export const week5Day5: SdDay = {
  slug: "w5-d5-async-workflows",
  week: 5,
  day: 5,
  title: "Async workflows and pipelines",
  summary: "Combine queues, state and retries into reliable multi-step processes.",
  ready: true,
  outcome:
    "Model a workflow as a state machine, control throughput with back-pressure, and design a scraping pipeline end to end.",
  sections: [
    {
      id: "workflow-states",
      title: "Workflow state machines",
      lead: "Long-running workflows need explicit state, transitions and recovery rules.",
      bullets: [
        "States such as queued, running, retrying, completed, failed and cancelled.",
        "Allowed transitions only — reject illegal ones (completed → running).",
        "Store attempt counts, timestamps and the last error.",
        "Resumable steps and checkpoints for long jobs.",
        "Expose progress and status to users.",
      ],
      example:
        "A cancelled export must not be marked completed by a worker that finishes late. The state machine rejects running → completed after cancellation.",
    },
    {
      id: "backpressure",
      title: "Back-pressure and throughput",
      lead: "Systems need ways to slow producers or limit work when consumers cannot keep up.",
      bullets: [
        "Queue depth grows when the arrival rate exceeds the processing rate.",
        "Bounded queues and rate limits push back on producers.",
        "Concurrency limits protect downstream dependencies.",
        "Priority queues keep urgent work moving.",
        "Load shedding or degraded mode when overloaded.",
      ],
      example:
        "Producers add 120 jobs/s; workers finish 100/s. Depth grows by 20 every second — 72,000 per hour — until something gives.",
    },
    {
      id: "scraping-pipeline",
      title: "Scraping pipeline exercise",
      lead: "Design a job-scraping pipeline as a set of independent, retryable stages.",
      bullets: [
        "Scheduler → fetch queue → parser workers → normalizer → deduplicator → database → search index.",
        "Respect site rate limits and robots policies; use per-source concurrency limits.",
        "Store raw snapshots so parsers can be re-run after fixes.",
        "Deduplicate by a stable fingerprint (normalized URL + title + company).",
        "Track the status, errors and metrics of every scrape run.",
      ],
      example:
        "When a site changes its HTML, only the parser stage fails. Raw pages are kept, so after a fix you replay parsing without refetching.",
    },
  ],
  checkpoints: [
    "Draw a workflow state machine with legal transitions.",
    "Calculate queue growth from arrival and service rates.",
    "List three back-pressure mechanisms.",
    "Sketch the scraping pipeline stages and where each can fail.",
  ],
  interviewQs: [
    "Design a system that scrapes 500 job sites daily.",
    "Your queue is growing faster than workers can drain it. What do you do?",
    "How would you let users cancel a long-running job safely?",
  ],
};
