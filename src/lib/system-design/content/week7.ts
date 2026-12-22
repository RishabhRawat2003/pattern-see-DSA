import type { SdDay } from "../types";

export const week7Day1: SdDay = {
  slug: "w7-d1-monolith-microservices",
  week: 7,
  day: 1,
  title: "Monolith and microservices",
  summary: "Choose service boundaries based on business domains, team ownership and operational maturity.",
  ready: true,
  outcome:
    "Argue for a modular monolith or microservices from team and domain facts, draw boundaries with bounded contexts, and migrate safely with the strangler pattern.",
  sections: [
    {
      id: "monolith",
      title: "Monolith",
      lead: "A monolith deploys application capabilities together as one unit.",
      bullets: [
        "Simple local development, debugging, transactions and deployment.",
        "A modular monolith keeps clear internal boundaries without network calls.",
        "Risks: tight coupling and growing build and test times.",
        "Scaling is whole-application unless workloads are separated.",
        "Often the best starting point for small teams.",
      ],
      example:
        "A 5-person team ships a job portal as one Next.js + Node app with modules for jobs, users and billing — one deploy, one database, real transactions.",
    },
    {
      id: "microservices",
      title: "Microservices",
      lead: "Microservices split capabilities into independently deployable services.",
      bullets: [
        "Independent deployment, scaling and team ownership.",
        "Each service owns its data; others access it only through its API or events.",
        "Network calls add latency, partial failures and versioning work.",
        "Need observability, CI/CD, contracts and on-call maturity first.",
        "Avoid a distributed monolith: services that must deploy together.",
      ],
      example:
        "If “orders” reads the “payments” tables directly, both services must change together — you have the costs of microservices without the independence.",
    },
    {
      id: "decomposition",
      title: "Service decomposition",
      lead: "Draw service boundaries around business capabilities and data ownership.",
      bullets: [
        "Domain-driven design: bounded contexts with their own language and model.",
        "High cohesion inside a service, low coupling between services.",
        "Avoid chatty synchronous chains (A → B → C → D for one request).",
        "Strangler fig: route features one by one from the old system to the new.",
        "Extract services only when there is a clear benefit.",
      ],
      example:
        "“Candidate” means a profile to the search team and an applicant with a pipeline stage to the hiring team — two bounded contexts, two models.",
    },
  ],
  checkpoints: [
    "List three benefits and three costs of microservices.",
    "Explain what a distributed monolith is.",
    "Identify bounded contexts in a job portal.",
    "Describe the strangler fig migration steps.",
  ],
  interviewQs: [
    "Should a 6-person startup use microservices?",
    "How do you decide where to split a monolith?",
    "How do you migrate a monolith without a big-bang rewrite?",
  ],
};

export const week7Day2: SdDay = {
  slug: "w7-d2-scaling",
  week: 7,
  day: 2,
  title: "Horizontal scaling and data scaling",
  summary: "Scale application tiers and data tiers using evidence from metrics.",
  ready: true,
  outcome:
    "Make app servers stateless and autoscale them on the right signal, scale reads with caches and replicas, and isolate heavy workloads.",
  sections: [
    {
      id: "app-scaling",
      title: "Application scaling",
      lead: "Stateless app servers can scale horizontally behind a load balancer.",
      bullets: [
        "Move sessions to a shared store or signed tokens; files to object storage.",
        "Autoscale on CPU, memory, queue depth or request rate.",
        "Readiness checks and connection draining make scale-in safe.",
        "Cold starts and warm-up affect how fast new capacity helps.",
        "Load testing reveals the real bottleneck before production does.",
      ],
      example:
        "Workers scale on queue depth, not CPU: 10,000 jobs waiting means add workers even if each worker's CPU looks idle while it waits on I/O.",
    },
    {
      id: "read-scaling",
      title: "Database and read scaling",
      lead: "Reduce database pressure before attempting complex data distribution.",
      bullets: [
        "Fix query patterns and indexes first.",
        "Cache hot reads and use read replicas.",
        "Precompute aggregates and summaries for dashboards.",
        "Use search engines for full-text and faceted search.",
        "Partition or shard only for proven scale limits.",
      ],
      example:
        "The admin dashboard counts applications per job on every load. A summary table updated by events turns a 4s query into 5ms.",
    },
    {
      id: "workload-isolation",
      title: "Workload isolation",
      lead: "Separate workloads with different latency, resource and reliability needs.",
      bullets: [
        "Separate API servers from background workers.",
        "Separate read-heavy and write-heavy paths (CQRS where justified).",
        "Run reporting and analytics off a replica or a warehouse.",
        "Give high-priority and low-priority queues their own workers.",
        "Tenant isolation for very large customers.",
      ],
      example:
        "A monthly export scans 50M rows on the primary and slows every API call. Moving it to a replica protects user-facing latency.",
    },
  ],
  checkpoints: [
    "List the state you must remove to scale an app horizontally.",
    "Pick an autoscaling signal for APIs and for workers.",
    "Order the read-scaling steps from cheapest to most complex.",
    "Name three workloads to isolate from the primary API.",
  ],
  interviewQs: [
    "Traffic will 10× next month. What do you do, in order?",
    "Why can't you just add more app servers forever?",
    "When is CQRS worth its complexity?",
  ],
};

export const week7Day3: SdDay = {
  slug: "w7-d3-infrastructure",
  week: 7,
  day: 3,
  title: "Infrastructure and deployment",
  summary: "Understand how applications are packaged, configured and deployed reliably.",
  ready: true,
  outcome:
    "Package a service as a lean container, compare rolling, blue-green and canary releases, and map system design pieces onto managed cloud services.",
  sections: [
    {
      id: "containers",
      title: "Containers and Docker",
      lead: "Containers package an application with its runtime dependencies.",
      bullets: [
        "Images, containers, layers and registries.",
        "Multi-stage builds keep production images small.",
        "Configuration and secrets come from the environment, never baked into images.",
        "Health checks and resource limits (CPU, memory).",
        "Docker Compose for local multi-service development.",
      ],
      example:
        "A multi-stage build compiles TypeScript in a full Node image, then copies only dist/ and production deps into a slim runtime image: 1.2 GB → 180 MB.",
    },
    {
      id: "deploy-strategies",
      title: "Deployment strategies",
      lead: "Release changes gradually and safely, with a fast way back.",
      bullets: [
        "Rolling deployments replace instances a few at a time.",
        "Blue-green switches all traffic between two full environments.",
        "Canary sends a small share of traffic to the new version first.",
        "Feature flags separate deploying code from releasing features.",
        "Schema changes must be backward compatible with the running version.",
      ],
      example:
        "A canary at 5% shows error rate rising from 0.2% to 3%. Automated rollback fires before 95% of users ever saw the bug.",
    },
    {
      id: "cloud-basics",
      title: "Cloud architecture basics",
      lead: "Map system design concepts to managed cloud services and network boundaries.",
      bullets: [
        "VPCs, subnets (public vs private), security groups and IAM roles.",
        "Managed databases, caches, queues and object storage.",
        "Availability zones for redundancy within a region.",
        "Infrastructure as code (Terraform, CDK) for repeatable environments.",
        "Cost monitoring and right-sizing from day one.",
      ],
      example:
        "The load balancer sits in public subnets; app servers, Postgres and Redis live in private subnets across two availability zones.",
    },
  ],
  checkpoints: [
    "Explain image layers and why multi-stage builds help.",
    "Compare rolling, blue-green and canary on cost and rollback speed.",
    "Explain why feature flags decouple deploy from release.",
    "Draw a VPC with public and private subnets across two AZs.",
  ],
  interviewQs: [
    "How would you deploy a change with zero downtime?",
    "Canary or blue-green — when would you pick each?",
    "Where should your database live in a VPC, and why?",
  ],
};

export const week7Day4: SdDay = {
  slug: "w7-d4-observability",
  week: 7,
  day: 4,
  title: "Observability and operations",
  summary: "Make production behaviour visible enough to detect, diagnose and recover from failures.",
  ready: true,
  outcome:
    "Write structured logs with correlation IDs, alert on golden signals and SLOs, follow a request with distributed tracing, and run an incident calmly.",
  sections: [
    {
      id: "logging",
      title: "Logging",
      lead: "Logs record discrete events and context for debugging.",
      bullets: [
        "Structured JSON logs that can be queried by field.",
        "Correlation or request IDs connect logs across services.",
        "Log levels and sampling control volume and cost.",
        "Never log passwords, tokens or unnecessary personal data.",
        "Centralized search and retention policies.",
      ],
      example:
        "One request ID copied into every service's logs turns “something failed around 14:02” into the exact chain of events in seconds.",
    },
    {
      id: "metrics-alerting",
      title: "Metrics and alerting",
      lead: "Metrics show numeric system behaviour over time.",
      bullets: [
        "Golden signals: latency, traffic, errors and saturation.",
        "RED for services (rate, errors, duration); USE for resources (utilization, saturation, errors).",
        "SLIs measure; SLOs set targets; error budgets say how much failure is acceptable.",
        "Alert on user impact, not on every symptom.",
        "Dashboards for API, database, cache and queues.",
      ],
      example:
        "SLO: 99.9% of requests succeed in under 300ms over 30 days. That allows ~43 minutes of bad service a month — the error budget.",
    },
    {
      id: "tracing-incidents",
      title: "Tracing and incident response",
      lead: "Distributed tracing follows a request across services; incident response restores service and learns.",
      bullets: [
        "Traces are made of spans with parent-child relationships.",
        "OpenTelemetry instruments services in a vendor-neutral way.",
        "Find the slow dependency on the critical path, not the busiest one.",
        "Runbooks, on-call ownership and clear incident roles.",
        "Blameless postmortems with concrete follow-ups.",
      ],
      example:
        "A trace shows checkout taking 2.1s, of which 1.8s is a fraud-check call nobody suspected.",
    },
  ],
  checkpoints: [
    "Write a structured log line with a request ID.",
    "Define an SLI, SLO and error budget for an API.",
    "Explain spans and the critical path in a trace.",
    "List the roles in an incident and the parts of a postmortem.",
  ],
  interviewQs: [
    "Users report the site is slow. Walk me through how you find the cause.",
    "What would you alert on for a payments API?",
    "What makes a good postmortem?",
  ],
};

export const week7Day5: SdDay = {
  slug: "w7-d5-security-tradeoffs",
  week: 7,
  day: 5,
  title: "Security and architecture trade-offs",
  summary: "Integrate security and trade-off reasoning into architecture decisions.",
  ready: true,
  outcome:
    "Separate authentication from authorization, apply least privilege and encryption across the system, and record decisions with explicit trade-offs.",
  sections: [
    {
      id: "auth-authz",
      title: "Authentication and authorization",
      lead: "Authentication verifies identity; authorization decides permitted actions.",
      bullets: [
        "Sessions vs JWTs: revocation, size and where state lives.",
        "OAuth 2.0 and OpenID Connect for delegated login.",
        "RBAC (roles) and ABAC (attributes) for permissions.",
        "Service-to-service identity with mTLS or signed tokens.",
        "Check permissions at every boundary — including object ownership.",
      ],
      example:
        "GET /applications/88 checks the user is logged in, then that they own application 88 or recruit for its job. Skipping the second check is an IDOR bug.",
    },
    {
      id: "app-security",
      title: "Application and data security",
      lead: "Security controls belong in architecture, code and operations together.",
      bullets: [
        "Input validation, output encoding and parameterized queries (OWASP Top 10).",
        "Secrets in a secret manager, rotated; least-privilege access everywhere.",
        "Encryption in transit (TLS) and at rest (KMS).",
        "Audit logs for sensitive actions.",
        "Abuse controls: rate limits, bot protection, anomaly detection.",
      ],
      example:
        "A worker that only reads resumes gets an IAM role allowing s3:GetObject on one bucket — not admin access “for now”.",
    },
    {
      id: "architecture-tradeoffs",
      title: "Architecture trade-offs",
      lead: "Every design improves some qualities while costing others.",
      bullets: [
        "Latency vs consistency; availability vs correctness.",
        "Simplicity vs flexibility; cost vs performance.",
        "Build vs buy; managed vs self-hosted.",
        "Write the assumptions that, if they change, change the design.",
        "Record decisions in Architecture Decision Records (ADRs).",
      ],
      example:
        "ADR-014: use managed Postgres over self-hosted. Costs 30% more; saves an estimated 8 engineer-hours a month of operations. Revisit at $5k/month.",
    },
  ],
  checkpoints: [
    "Explain authentication vs authorization with an IDOR example.",
    "Compare sessions and JWTs on revocation.",
    "List five controls from the OWASP Top 10 mindset.",
    "Write a one-paragraph ADR with alternatives and consequences.",
  ],
  interviewQs: [
    "Sessions or JWTs for a web app — and how do you log a user out everywhere?",
    "How do services authenticate each other?",
    "Tell me about a trade-off you made and what it cost.",
  ],
};
