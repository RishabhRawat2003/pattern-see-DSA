import type { SdDay } from "../types";

export const week3Day1: SdDay = {
  slug: "w3-d1-sql-vs-nosql",
  week: 3,
  day: 1,
  title: "SQL vs NoSQL",
  summary:
    "Select a database based on data relationships, access patterns, consistency needs and operational constraints — not popularity.",
  ready: true,
  outcome:
    "Explain what relational databases guarantee, name the four NoSQL families and their fits, and justify a database choice from access patterns.",
  sections: [
    {
      id: "relational-db",
      title: "Relational databases",
      lead: "Relational databases store data in tables with defined relationships and constraints, and enforce them on every write.",
      bullets: [
        "Tables, rows and columns; primary keys identify rows, foreign keys link tables.",
        "Constraints (NOT NULL, UNIQUE, CHECK, FOREIGN KEY) reject bad data at the database, not just in app code.",
        "Normalization stores each fact once, so an update happens in one place.",
        "Joins and multi-statement transactions let you query and change related data together.",
        "PostgreSQL and MySQL shine for orders, payments, inventory and accounting.",
      ],
      example:
        "Placing an order inserts the order, its items, and decrements stock in one transaction. If stock would go negative, a CHECK constraint fails and nothing is saved.",
    },
    {
      id: "nosql-families",
      title: "NoSQL database families",
      lead: "NoSQL is a broad label for several different data models, not one database design.",
      bullets: [
        "Document stores (MongoDB): JSON-like documents read and written as one aggregate.",
        "Key-value stores (Redis, DynamoDB): fast lookup by key — sessions, caches, simple state.",
        "Wide-column stores (Cassandra): huge datasets queried by partition key; you design tables per query.",
        "Graph databases (Neo4j): nodes and edges for multi-hop relationship traversals.",
        "In MongoDB, embed data read together; reference data that is shared or managed independently.",
      ],
      example:
        "A job scraped from a source arrives with source-specific fields. A document can store it as-is, while the fields you filter on stay consistent and indexed.",
    },
    {
      id: "choosing-db",
      title: "Choosing SQL or NoSQL",
      lead: "Let query patterns, consistency needs, relationship complexity, scale and team experience drive the choice.",
      bullets: [
        "Schema flexibility vs schema enforcement — who catches bad data, the app or the database?",
        "Joins and transactions vs denormalized aggregate reads.",
        "Horizontal scaling options and the operational cost of running the system.",
        "Backups, indexing, tooling and what your team already runs well.",
        "Polyglot persistence only when each database has a clear purpose.",
      ],
      example:
        "PostgreSQL for payments and orders; MongoDB for flexible job-source documents — only if the access patterns justify a second database to operate.",
    },
  ],
  checkpoints: [
    "Explain what a foreign key and a CHECK constraint protect against.",
    "Name the four NoSQL families with one good use case each.",
    "Explain when to embed versus reference in a document model.",
    "Justify a database choice for a payments service and for a session store.",
  ],
  interviewQs: [
    "Would you use SQL or NoSQL for a job portal? Walk through your reasoning.",
    "What do you give up when you move from a relational database to a document store?",
    "When is it reasonable to run two different databases in one product?",
  ],
};

export const week3Day2: SdDay = {
  slug: "w3-d2-data-modelling",
  week: 3,
  day: 2,
  title: "Data modelling and schema design",
  summary: "Translate application requirements into durable and queryable data structures.",
  ready: true,
  outcome:
    "Start a model from access patterns, design relational tables with the right constraints, and draw document boundaries that will not grow without limit.",
  sections: [
    {
      id: "access-patterns",
      title: "Requirements and access patterns",
      lead: "Model around the operations the application must perform, not around the nouns in the spec.",
      bullets: [
        "Identify entities, relationships, cardinality and lifecycle (created, updated, archived, deleted).",
        "List the common reads, writes, filters, sorts and reporting queries — with rough frequencies.",
        "Estimate record growth and retention: rows per day × days kept.",
        "Define who owns each piece of data and which invariants must always hold.",
      ],
      example:
        "“Show open jobs in a city, newest first, 20 per page” is a read you will run millions of times. It shapes the indexes and the table design more than any entity diagram.",
    },
    {
      id: "relational-modelling",
      title: "Relational modelling",
      lead: "Design tables and constraints so the database itself enforces business rules.",
      bullets: [
        "One-to-one, one-to-many and many-to-many (with a join table) relationships.",
        "Foreign keys, unique constraints and check constraints encode rules.",
        "1NF: atomic values. 2NF/3NF: every column depends on the key, the whole key, and nothing but the key.",
        "Denormalize for read speed only when you accept keeping copies in sync.",
        "Add created_at/updated_at, soft-delete flags and audit fields; change schemas through migrations.",
      ],
      example:
        "Copying company_name into every job row saves a join, but when a company renames itself you must update thousands of rows — or show stale names.",
    },
    {
      id: "document-modelling",
      title: "Document modelling",
      lead: "Draw document boundaries around data that is read and written together.",
      bullets: [
        "Embed when data is owned by the parent and read with it; reference when it is shared or grows independently.",
        "Documents have size limits (16 MB in MongoDB) — avoid unbounded arrays.",
        "Use schema validation and evolve schemas gradually with versioned documents.",
        "Updates within one document are atomic; changes across documents may need transactions.",
        "Index the fields you actually filter and sort on.",
      ],
      example:
        "Embedding every application inside a job document works for 10 applicants and breaks at 50,000. Store applications in their own collection with a jobId reference.",
    },
  ],
  checkpoints: [
    "List the top five queries for a job portal before drawing any tables.",
    "Model jobs, companies, users and applications with keys and constraints.",
    "Explain the cost of denormalizing one field.",
    "Explain why an unbounded embedded array is a design smell.",
  ],
  interviewQs: [
    "Design the schema for a job portal with bookmarks and applications.",
    "When would you deliberately denormalize, and how do you keep the copies correct?",
    "Model comments on a post in MongoDB — embed or reference?",
  ],
};

export const week3Day3: SdDay = {
  slug: "w3-d3-indexes-query-performance",
  week: 3,
  day: 3,
  title: "Indexes and query performance",
  summary: "Understand how databases locate records and how to investigate slow queries.",
  ready: true,
  outcome:
    "Explain how a B-tree index turns a scan into a seek, read a query plan, fix an N+1 problem, and order composite index columns correctly.",
  sections: [
    {
      id: "index-fundamentals",
      title: "Index fundamentals",
      lead: "An index is an extra, ordered data structure that speeds up selected lookups at the cost of storage and write work.",
      bullets: [
        "B-tree / B+ tree indexes keep keys sorted, so equality and range lookups take a few page reads.",
        "Clustered indexes store rows in key order; non-clustered indexes point to rows elsewhere.",
        "Primary, unique, composite and partial (WHERE status = 'open') indexes.",
        "Selectivity matters: an index on a boolean column rarely helps.",
        "Composite indexes follow the leftmost-prefix rule: (city, status) helps city queries, not status-only queries.",
      ],
      example:
        "Finding one user by email in 10 million rows: a full scan reads every row; a B-tree index reads about 4 pages.",
    },
    {
      id: "query-planning",
      title: "Query planning",
      lead: "The query planner picks an execution strategy from statistics, available indexes and estimated cost.",
      bullets: [
        "EXPLAIN shows the plan; EXPLAIN ANALYZE runs it and shows real timings and row counts.",
        "MongoDB's explain() shows stages such as COLLSCAN vs IXSCAN.",
        "Sequential scans are fine for small tables or when most rows match.",
        "Filter early, select only needed columns, and avoid large in-memory sorts.",
        "N+1 queries: one query for a list plus one per item — batch with IN (...) or a join.",
      ],
      example:
        "Loading 50 jobs then fetching each company separately is 51 round trips. One query with WHERE id IN (...) makes it 2.",
    },
    {
      id: "index-tuning",
      title: "Index trade-offs and tuning",
      lead: "More indexes are not always better: every insert and update must maintain them.",
      bullets: [
        "Indexes cost storage and slow down writes (write amplification).",
        "A covering index holds every column the query needs, enabling index-only scans.",
        "Order composite columns: equality filters first, then range or sort columns.",
        "Use slow-query logs and pg_stat_statements to find what to fix.",
        "Validate with execution time and rows examined, not intuition.",
      ],
      example:
        "WHERE status = 'open' AND city = 'Pune' ORDER BY created_at DESC is served by (status, city, created_at) with no separate sort.",
    },
  ],
  checkpoints: [
    "Explain why a B-tree lookup is logarithmic.",
    "Read an EXPLAIN plan and spot a sequential scan.",
    "Fix an N+1 query in an ORM-style loop.",
    "Order the columns of a composite index for a filter + sort query.",
  ],
  interviewQs: [
    "A query got slow as the table grew. How do you investigate?",
    "Why might adding an index make the application slower overall?",
    "Explain the leftmost-prefix rule with an example.",
  ],
};

export const week3Day4: SdDay = {
  slug: "w3-d4-replication-sharding",
  week: 3,
  day: 4,
  title: "Replication and sharding",
  summary:
    "Scale database reads and data volume while understanding consistency and failure implications.",
  ready: true,
  outcome:
    "Explain replication lag and how to route reads around it, choose a shard key that spreads load evenly, and scale a database in the right order.",
  sections: [
    {
      id: "replication",
      title: "Replication",
      lead: "Replication copies data from one database node to others for availability or read scaling.",
      bullets: [
        "Primary/replica (leader/follower): writes go to the primary, replicas apply its log.",
        "Asynchronous replication is fast but replicas lag; synchronous waits for a replica and slows writes.",
        "Replication lag causes stale reads — a user may not see what they just wrote.",
        "Failover promotes a replica; without fencing, two primaries (split brain) can accept writes.",
        "Send consistency-sensitive reads (just-written data) to the primary.",
      ],
      example:
        "A user updates their profile, the page reloads from a replica 200ms behind, and shows the old name. Route that user's reads to the primary for a few seconds after a write.",
    },
    {
      id: "sharding",
      title: "Partitioning and sharding",
      lead: "Partitioning splits data into pieces; sharding puts those pieces on separate database nodes.",
      bullets: [
        "Horizontal partitioning by range, hash or list; vertical partitioning splits columns or features.",
        "A good shard key spreads both data and traffic evenly.",
        "Hot partitions and skew appear when one key (a big tenant, today's date) gets most traffic.",
        "Rebalancing moves data when shards are added; hash mod N moves almost everything.",
        "Cross-shard joins and transactions are slow and complex — design so most queries hit one shard.",
      ],
      example:
        "Sharding a log table by date sends every write to today's shard. Sharding by hash(user_id) spreads writes, but “all logs for today” now touches every shard.",
    },
    {
      id: "db-scaling-strategy",
      title: "Database scaling strategy",
      lead: "Scale in stages, and measure before adding expensive distributed complexity.",
      bullets: [
        "Optimize schema and queries first — it is the cheapest win.",
        "Add indexes and connection pooling.",
        "Add read replicas for reads that tolerate a little staleness.",
        "Partition large tables when maintenance or query patterns justify it.",
        "Shard only when a single primary is a demonstrated limit.",
      ],
      example:
        "A dashboard query doing a sequential scan is fixed by one index. Sharding would have cost months and not helped.",
    },
  ],
  checkpoints: [
    "Explain replication lag and one way to avoid stale reads for the writer.",
    "Explain split brain and how fencing prevents it.",
    "Pick a shard key for a multi-tenant SaaS and name its risk.",
    "List the database scaling steps in order.",
  ],
  interviewQs: [
    "Read replicas or sharding — how do you decide?",
    "How do you choose a shard key, and what happens when one tenant is huge?",
    "Your primary fails. What happens to in-flight writes with async replication?",
  ],
};

export const week3Day5: SdDay = {
  slug: "w3-d5-connections-operations",
  week: 3,
  day: 5,
  title: "Connections, transactions and operations",
  summary: "Understand the operational pieces needed for a reliable database-backed application.",
  ready: true,
  outcome:
    "Size connection pools across instances, prevent lost updates with locking, and change a live schema with expand-and-contract migrations.",
  sections: [
    {
      id: "connection-pooling",
      title: "Connection pooling",
      lead: "A pool reuses a limited set of database connections instead of opening one per request.",
      bullets: [
        "Opening a connection costs TCP + TLS + auth — often several milliseconds.",
        "Tune pool size, queue wait time, idle timeout and maximum connection lifetime.",
        "Total connections = instances × pool size — it must stay under the database's max_connections.",
        "Node.js: one pg.Pool per process; MongoDB drivers reuse one client.",
        "Too many connections overload the database with memory and context switching.",
      ],
      example:
        "20 instances × pool of 20 = 400 connections against a Postgres limit of 200 — new instances start failing during autoscaling.",
    },
    {
      id: "transactions-concurrency",
      title: "Transactions and concurrency",
      lead: "Coordinate related changes while controlling concurrent access to the same rows.",
      bullets: [
        "Choose transaction boundaries and isolation levels deliberately.",
        "Optimistic locking checks a version column on update; pessimistic locking uses SELECT … FOR UPDATE.",
        "Deadlocks and lock waits happen — keep transactions short and retry on serialization errors.",
        "Unique constraints are the last line of defence against duplicate business records.",
        "Never hold a transaction open while calling a slow external service.",
      ],
      example:
        "Two people book the last seat at the same moment. Without locking both succeed; with FOR UPDATE the second waits, then sees zero seats.",
    },
    {
      id: "backups-migrations",
      title: "Backups, migrations and maintenance",
      lead: "Plan for schema evolution and recovery, not only for normal queries.",
      bullets: [
        "Logical backups (pg_dump) vs physical backups, plus point-in-time recovery from WAL.",
        "Run restore drills — a backup you have never restored is a hope, not a plan.",
        "Migrations must work with both the old and new app version during a deploy.",
        "Expand and contract: add new → write both → backfill → switch reads → remove old.",
        "Watch vacuum, analyze, index bloat and disk usage in PostgreSQL.",
      ],
      example:
        "Renaming a column in one step breaks the old app version still serving traffic. Expand-and-contract renames it across several safe deploys.",
    },
  ],
  checkpoints: [
    "Calculate total connections for a fleet and compare to max_connections.",
    "Explain optimistic vs pessimistic locking with the last-seat example.",
    "Describe the expand-and-contract steps for renaming a column.",
    "Explain RPO and how point-in-time recovery helps.",
  ],
  interviewQs: [
    "Your app scales to 50 instances and the database falls over. Why, and what do you do?",
    "How do you prevent two users from buying the last item?",
    "How do you ship a breaking schema change with zero downtime?",
  ],
};
