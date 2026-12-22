"use client";

import type { ReactNode } from "react";
import { ArchDemo } from "./engines/ArchDemo";
import { CompareDemo } from "./engines/CompareDemo";
import { EstimatorDemo, fmtBytes, fmtNum } from "./engines/EstimatorDemo";
import { FlowDemo } from "./engines/FlowDemo";
import { StateMachineDemo } from "./engines/StateMachineDemo";
import { IndexScanDemo } from "./IndexScanDemo";
import { ShardingDemo } from "./ShardingDemo";

export const week3Demos: Record<string, () => ReactNode> = {
  // ── Day 1 ───────────────────────────────────────────────
  "relational-db": () => (
    <FlowDemo
      config={{
        title: "Relational transaction · place an order",
        actors: [
          { id: "app", label: "app" },
          { id: "orders", label: "orders", sub: "table" },
          { id: "stock", label: "inventory", sub: "CHECK qty ≥ 0" },
        ],
        scenarioLabel: "Stock",
        scenarios: [
          {
            id: "ok",
            label: "In stock (qty 3)",
            steps: [
              { from: "app", to: "app", label: "BEGIN", note: "Start one transaction for the whole order." },
              { from: "app", to: "orders", label: "INSERT order #91", note: "Insert the order row. Not visible to others yet." },
              { from: "app", to: "stock", label: "UPDATE qty = qty - 1", note: "Decrement stock: 3 → 2. The CHECK constraint passes.", tone: "good" },
              { from: "app", to: "app", label: "COMMIT", note: "Both changes become visible together.", tone: "good" },
            ],
            outcome: { tone: "good", text: "order and stock change are saved atomically." },
            stats: [
              { label: "Order saved", value: "yes", tone: "good" },
              { label: "Stock", value: "2", tone: "good" },
            ],
          },
          {
            id: "out",
            label: "Out of stock (qty 0)",
            steps: [
              { from: "app", to: "app", label: "BEGIN", note: "Start one transaction for the whole order." },
              { from: "app", to: "orders", label: "INSERT order #92", note: "The order row is inserted inside the transaction." },
              { from: "app", to: "stock", label: "UPDATE qty = qty - 1", note: "0 − 1 = −1 violates CHECK (qty >= 0).", tone: "bad" },
              { from: "stock", to: "app", label: "ERROR: check violation", note: "The database refuses the write.", tone: "bad" },
              { from: "app", to: "app", label: "ROLLBACK", note: "The order insert is undone too.", tone: "warn" },
            ],
            outcome: { tone: "good", text: "no half-saved order exists — the constraint protected the business rule." },
            stats: [
              { label: "Order saved", value: "no", tone: "good", hint: "rolled back" },
              { label: "Stock", value: "0", tone: "good" },
            ],
          },
        ],
      }}
    />
  ),
  "nosql-families": () => (
    <CompareDemo
      config={{
        title: "NoSQL families · same data, different shapes",
        optionLabel: "Family",
        metrics: [
          { label: "Flexible schema" },
          { label: "Relationship queries" },
          { label: "Horizontal scale" },
          { label: "Ad-hoc querying" },
        ],
        options: [
          {
            id: "doc",
            label: "Document",
            scores: [90, 35, 70, 70],
            code: '// MongoDB · jobs\n{ _id: 42, title: "Backend", company: { id: 7, name: "Acme" },\n  skills: ["node", "postgres"], source: { site: "x", raw: {…} } }',
            good: ["Read a whole aggregate in one call", "Fields can vary per document"],
            bad: ["Joins are limited ($lookup)", "Duplicated data must be kept in sync"],
            verdict: "Documents fit aggregates read together — a job with its source payload, a user profile with settings.",
          },
          {
            id: "kv",
            label: "Key-value",
            scores: [60, 5, 95, 5],
            code: 'SET session:9f2c \'{"userId":7,"role":"recruiter"}\' EX 3600\nGET session:9f2c',
            good: ["Sub-millisecond lookups", "Trivial to shard by key"],
            bad: ["Only query by key", "No relationships"],
            verdict: "Key-value stores are perfect when you always know the key: sessions, caches, feature flags, rate-limit counters.",
          },
          {
            id: "wide",
            label: "Wide-column",
            scores: [55, 10, 98, 20],
            code: "-- Cassandra: one table per query\nCREATE TABLE events_by_user (\n  user_id uuid, ts timeuuid, type text,\n  PRIMARY KEY ((user_id), ts)\n) WITH CLUSTERING ORDER BY (ts DESC);",
            good: ["Massive write throughput", "Predictable latency at scale"],
            bad: ["You design tables around each query", "Ad-hoc queries are painful"],
            verdict: "Wide-column stores handle huge, write-heavy datasets read by partition key — event logs, time series, messages.",
          },
          {
            id: "graph",
            label: "Graph",
            scores: [65, 98, 35, 60],
            code: "// Neo4j: candidates two hops from a recruiter\nMATCH (r:Recruiter {id: 7})-[:KNOWS*1..2]-(c:Candidate)\nRETURN c LIMIT 20",
            good: ["Multi-hop traversals are fast", "Relationships are first-class"],
            bad: ["Harder to scale horizontally", "Niche for simple CRUD"],
            verdict: "Graphs win when the questions are about connections: recommendations, fraud rings, “people you may know”.",
          },
        ],
      }}
    />
  ),
  "choosing-db": () => (
    <CompareDemo
      config={{
        title: "Choosing a database · what does the workload need?",
        optionLabel: "Workload",
        metrics: [
          { label: "Multi-row transactions" },
          { label: "Relationships / joins" },
          { label: "Schema variability" },
          { label: "Write volume" },
        ],
        options: [
          {
            id: "payments",
            label: "Payments",
            scores: [100, 80, 10, 40],
            good: ["ACID transactions", "Constraints and foreign keys", "Mature tooling and backups"],
            bad: ["Sharding is manual work at very large scale"],
            verdict: "PostgreSQL. Money needs transactions, constraints and auditability far more than schema flexibility.",
            tone: "good",
          },
          {
            id: "jobsrc",
            label: "Scraped job sources",
            scores: [20, 30, 90, 60],
            good: ["Store varied source payloads as-is", "Index the normalized fields you filter on"],
            bad: ["A second database to operate"],
            verdict: "MongoDB (or a Postgres JSONB column). Choose a second database only if access patterns truly justify it.",
            tone: "info",
          },
          {
            id: "sessions",
            label: "Sessions",
            scores: [5, 0, 30, 70],
            good: ["Lookup by key in under a millisecond", "TTL expires sessions automatically"],
            bad: ["Memory-bound; persistence is optional"],
            verdict: "Redis. Every read is “get session by id” with an expiry.",
            tone: "good",
          },
          {
            id: "events",
            label: "Analytics events",
            scores: [5, 10, 40, 100],
            good: ["Append-only, very high write rate", "Partition by time or user"],
            bad: ["Ad-hoc analysis needs a warehouse"],
            verdict: "A wide-column store or an append-optimized pipeline into a warehouse — not your transactional database.",
            tone: "info",
          },
        ],
      }}
    />
  ),

  // ── Day 2 ───────────────────────────────────────────────
  "access-patterns": () => (
    <EstimatorDemo
      config={{
        title: "Growth estimate · job portal tables",
        inputs: [
          { id: "jobs", label: "New jobs per day", min: 1000, max: 200000, step: 1000, value: 20000, format: fmtNum },
          { id: "apps", label: "Applications per job", min: 1, max: 50, step: 1, value: 8 },
          { id: "years", label: "Retention (years)", min: 1, max: 10, step: 1, value: 3 },
          { id: "row", label: "Avg job row size", min: 500, max: 10000, step: 500, value: 2000, format: (v) => fmtBytes(v) },
        ],
        compute: (v) => {
          const jobRows = v.jobs * 365 * v.years;
          const appRows = jobRows * v.apps;
          const bytes = jobRows * v.row + appRows * 300;
          const withIdx = bytes * 1.6;
          return {
            outputs: [
              { label: "Job rows", value: fmtNum(jobRows) },
              { label: "Application rows", value: fmtNum(appRows), tone: appRows > 1e9 ? "warn" : "neutral" },
              { label: "Storage + indexes", value: fmtBytes(withIdx), tone: withIdx > 2e12 ? "bad" : withIdx > 5e11 ? "warn" : "good", hint: "indexes ≈ +60%" },
            ],
            note:
              withIdx > 2e12
                ? "Multiple terabytes: plan partitioning by date and an archival policy from day one."
                : withIdx > 5e11
                  ? "Hundreds of gigabytes fit one well-tuned Postgres, but partition the application table by month for easier retention."
                  : "Comfortably one database node. Spend effort on indexes for the hot queries, not on sharding.",
            tone: withIdx > 2e12 ? "bad" : undefined,
          };
        },
      }}
    />
  ),
  "relational-modelling": () => (
    <CompareDemo
      config={{
        title: "Modelling jobs and companies",
        optionLabel: "Design",
        metrics: [
          { label: "Single source of truth" },
          { label: "Read speed (job list)" },
          { label: "Update simplicity" },
          { label: "DB-enforced rules" },
        ],
        options: [
          {
            id: "norm",
            label: "Normalized (3NF)",
            scores: [100, 65, 95, 95],
            code: "CREATE TABLE companies (id bigint PRIMARY KEY, name text NOT NULL UNIQUE);\nCREATE TABLE jobs (\n  id bigint PRIMARY KEY,\n  company_id bigint NOT NULL REFERENCES companies(id),\n  title text NOT NULL,\n  status text NOT NULL CHECK (status IN ('open','closed')),\n  created_at timestamptz NOT NULL DEFAULT now()\n);\nCREATE TABLE applications (\n  job_id bigint REFERENCES jobs(id), user_id bigint REFERENCES users(id),\n  PRIMARY KEY (job_id, user_id)   -- one application per user per job\n);",
            good: ["Rename a company in one row", "Constraints prevent orphans and duplicates"],
            bad: ["Job list needs a join"],
            verdict: "Start here. Joins on indexed keys are cheap; correctness problems are expensive.",
            tone: "good",
          },
          {
            id: "denorm",
            label: "Denormalized name",
            scores: [45, 85, 35, 70],
            code: "ALTER TABLE jobs ADD COLUMN company_name text;\n-- every company rename must now also run:\nUPDATE jobs SET company_name = $new WHERE company_id = $id;",
            good: ["Job list without a join"],
            bad: ["Copies drift if any write path forgets the update", "Renames touch thousands of rows"],
            verdict: "Denormalize only for a measured read problem, and own the sync path (trigger, event or job).",
            tone: "warn",
          },
          {
            id: "blob",
            label: "JSON blob column",
            scores: [40, 70, 55, 15],
            code: "CREATE TABLE jobs (id bigint PRIMARY KEY, data jsonb);\n-- status typo 'opne' is accepted silently",
            good: ["Very flexible"],
            bad: ["No constraints or foreign keys", "Harder to index and migrate"],
            verdict: "Fine for genuinely variable attributes, not for the core fields your business rules depend on.",
            tone: "bad",
          },
        ],
      }}
    />
  ),
  "document-modelling": () => (
    <CompareDemo
      config={{
        title: "Document boundaries · job and applications",
        optionLabel: "Model",
        metrics: [
          { label: "Read job page in 1 query" },
          { label: "Bounded document size" },
          { label: "Atomic update scope" },
          { label: "Query applications alone" },
        ],
        options: [
          {
            id: "embed",
            label: "Embed all",
            scores: [100, 10, 90, 20],
            values: ["1 read", "unbounded", "1 doc", "hard"],
            code: '{ _id: 42, title: "Backend",\n  applications: [ { userId: 1, … }, { userId: 2, … }, /* 50,000 more */ ] }',
            good: ["One read for the whole page"],
            bad: ["Hits the 16 MB limit", "Every new application rewrites a huge document"],
            verdict: "Embedding an unbounded, independently-growing list is the classic document-model mistake.",
            tone: "bad",
          },
          {
            id: "ref",
            label: "Reference",
            scores: [60, 100, 60, 100],
            values: ["2 reads", "bounded", "per doc", "easy"],
            code: '// jobs\n{ _id: 42, title: "Backend", company: { id: 7, name: "Acme" } }\n// applications (index: { jobId: 1, createdAt: -1 })\n{ _id: …, jobId: 42, userId: 1, status: "applied" }',
            good: ["Documents stay small", "Applications queried and paged on their own"],
            bad: ["Two queries for the job page"],
            verdict: "Reference data that grows independently or is queried on its own. Embed small, owned data like the company summary.",
            tone: "good",
          },
          {
            id: "hybrid",
            label: "Embed a summary",
            scores: [90, 95, 70, 100],
            values: ["1 read", "bounded", "per doc", "easy"],
            code: '{ _id: 42, title: "Backend", applicationCount: 51234,\n  recentApplicants: [ /* last 5 only */ ] }',
            good: ["Fast page with counts and a preview", "Full list lives in its own collection"],
            bad: ["Summary must be updated alongside inserts"],
            verdict: "A bounded summary (count + last 5) gives the speed of embedding without unbounded growth.",
            tone: "good",
          },
        ],
      }}
    />
  ),

  // ── Day 3 ───────────────────────────────────────────────
  "index-fundamentals": () => <IndexScanDemo />,
  "query-planning": () => (
    <FlowDemo
      config={{
        title: "N+1 queries · load 3 jobs with their company",
        actors: [
          { id: "app", label: "API" },
          { id: "db", label: "Postgres" },
        ],
        scenarioLabel: "Strategy",
        scenarios: [
          {
            id: "n1",
            label: "N+1 (ORM loop)",
            steps: [
              { from: "app", to: "db", label: "SELECT * FROM jobs LIMIT 3", note: "One query for the list." },
              { from: "db", to: "app", label: "3 jobs", note: "Now the loop starts…" },
              { from: "app", to: "db", label: "SELECT company WHERE id=7", note: "Query per job #1.", tone: "warn" },
              { from: "app", to: "db", label: "SELECT company WHERE id=9", note: "Query per job #2.", tone: "warn" },
              { from: "app", to: "db", label: "SELECT company WHERE id=7", note: "Query per job #3 — the same company again.", tone: "warn" },
              { from: "db", to: "app", label: "companies", note: "With 50 jobs per page this is 51 round trips.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "latency grows linearly with page size." },
            stats: [
              { label: "Round trips", value: "1 + N = 4", tone: "bad", hint: "51 for a 50-item page" },
              { label: "Time at 2ms RTT", value: "~102ms", tone: "bad", hint: "50-item page" },
            ],
          },
          {
            id: "batch",
            label: "Batched IN (…)",
            steps: [
              { from: "app", to: "db", label: "SELECT * FROM jobs LIMIT 3", note: "One query for the list." },
              { from: "db", to: "app", label: "3 jobs", note: "Collect distinct company ids: {7, 9}." },
              { from: "app", to: "db", label: "SELECT … WHERE id IN (7, 9)", note: "One batched query for all companies.", tone: "good" },
              { from: "db", to: "app", label: "2 companies", note: "Stitch companies onto jobs in memory.", tone: "good" },
            ],
            outcome: { tone: "good", text: "2 round trips no matter the page size (this is what DataLoader does)." },
            stats: [
              { label: "Round trips", value: "2", tone: "good" },
              { label: "Time at 2ms RTT", value: "~4ms", tone: "good" },
            ],
          },
          {
            id: "join",
            label: "JOIN",
            steps: [
              { from: "app", to: "db", label: "SELECT j.*, c.name FROM jobs j", note: "JOIN companies c ON c.id = j.company_id LIMIT 3." },
              { from: "db", to: "db", label: "Nested loop on companies_pkey", note: "EXPLAIN shows an index lookup per job — cheap.", tone: "info" },
              { from: "db", to: "app", label: "3 rows with company name", note: "One round trip.", tone: "good" },
            ],
            outcome: { tone: "good", text: "1 round trip; check EXPLAIN ANALYZE to confirm the join uses indexes." },
            stats: [
              { label: "Round trips", value: "1", tone: "good" },
              { label: "Time at 2ms RTT", value: "~2ms", tone: "good" },
            ],
          },
        ],
      }}
    />
  ),
  "index-tuning": () => (
    <CompareDemo
      config={{
        title: "WHERE status='open' AND city='Pune' ORDER BY created_at DESC LIMIT 20",
        optionLabel: "Index",
        metrics: [
          { label: "Rows examined", invert: true },
          { label: "Extra sort step", invert: true },
          { label: "Write overhead", invert: true },
          { label: "Index size", invert: true },
        ],
        options: [
          {
            id: "none",
            label: "None",
            scores: [100, 100, 0, 0],
            values: ["2,000,000", "yes", "none", "0"],
            code: "Limit\n  -> Sort (top-N)  Sort Key: created_at DESC\n    -> Seq Scan on jobs  Filter: status='open' AND city='Pune'\n       Rows Removed by Filter: 1,994,000",
            verdict: "Scans every row, then sorts the matches. Execution time: ~900ms.",
            tone: "bad",
          },
          {
            id: "created",
            label: "(created_at)",
            scores: [55, 0, 25, 25],
            values: ["~6,600", "no", "+1 index", "small"],
            code: "Limit\n  -> Index Scan Backward using jobs_created_at_idx\n     Filter: status='open' AND city='Pune'\n     Rows Removed by Filter: 6,580",
            verdict: "Walks newest-first and filters as it goes. Fast when matches are common, slow for rare cities.",
            tone: "warn",
          },
          {
            id: "wrong",
            label: "(created_at, city, status)",
            scores: [55, 0, 35, 40],
            values: ["~6,600", "no", "+1 index", "medium"],
            code: "-- range/sort column first: city and status cannot narrow the scan\nIndex Scan Backward using jobs_created_city_status_idx\n  Filter: status='open' AND city='Pune'",
            verdict: "Wrong order: with the sort column first, the equality columns cannot be used to seek.",
            tone: "warn",
          },
          {
            id: "right",
            label: "(status, city, created_at)",
            scores: [3, 0, 35, 40],
            values: ["20", "no", "+1 index", "medium"],
            code: "Limit\n  -> Index Scan Backward using jobs_status_city_created_idx\n     Index Cond: status='open' AND city='Pune'\n-- rows examined: 20 · time: 0.4ms",
            verdict: "Equality columns first, then the sort column: the index seeks straight to Pune/open and reads 20 rows in order.",
            tone: "good",
          },
          {
            id: "covering",
            label: "+ INCLUDE (title)",
            scores: [3, 0, 45, 60],
            values: ["20", "no", "+1 wider index", "larger"],
            code: "Limit\n  -> Index Only Scan Backward using jobs_feed_covering_idx\n     Heap Fetches: 0",
            verdict: "A covering index answers from the index alone (no table lookups) — at the cost of a larger index to maintain.",
            tone: "good",
          },
        ],
      }}
    />
  ),

  // ── Day 4 ───────────────────────────────────────────────
  replication: () => (
    <FlowDemo
      config={{
        title: "Replication lag · update a profile, then reload",
        actors: [
          { id: "user", label: "browser" },
          { id: "api", label: "API" },
          { id: "primary", label: "primary" },
          { id: "replica", label: "replica" },
        ],
        scenarioLabel: "Setup",
        scenarios: [
          {
            id: "async",
            label: "Async, reads from replica",
            steps: [
              { from: "user", to: "api", label: "PATCH name = Asha", note: "User renames themself." },
              { from: "api", to: "primary", label: "UPDATE users", note: "Writes always go to the primary." },
              { from: "primary", to: "api", label: "OK (committed)", note: "Primary commits immediately.", tone: "good" },
              { from: "primary", to: "replica", label: "WAL ship (250ms lag)", note: "Replication is still in flight…", lost: true, tone: "warn" },
              { from: "user", to: "api", label: "GET /me", note: "The page reloads 50ms later." },
              { from: "api", to: "replica", label: "SELECT name", note: "Reads are routed to the replica." },
              { from: "replica", to: "user", label: "name = Anita (old!)", note: "The replica has not applied the change yet.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "the user thinks the save failed." },
            stats: [{ label: "Write latency", value: "4ms", tone: "good" }, { label: "Saw own write", value: "no", tone: "bad" }],
          },
          {
            id: "ryw",
            label: "Async + read-your-writes",
            steps: [
              { from: "user", to: "api", label: "PATCH name = Asha", note: "User renames themself." },
              { from: "api", to: "primary", label: "UPDATE users", note: "API also sets a short ‘recently wrote’ flag for this user." },
              { from: "primary", to: "api", label: "OK", note: "Committed on the primary.", tone: "good" },
              { from: "user", to: "api", label: "GET /me", note: "Reload within 5 seconds of a write." },
              { from: "api", to: "primary", label: "SELECT name (pinned)", note: "This user's reads go to the primary for a few seconds.", tone: "info" },
              { from: "primary", to: "user", label: "name = Asha", note: "Fresh data for the writer; everyone else still reads replicas.", tone: "good" },
            ],
            outcome: { tone: "good", text: "replicas still absorb most reads, and writers see their own changes." },
            stats: [{ label: "Write latency", value: "4ms", tone: "good" }, { label: "Saw own write", value: "yes", tone: "good" }],
          },
          {
            id: "sync",
            label: "Synchronous replica",
            steps: [
              { from: "user", to: "api", label: "PATCH name = Asha", note: "User renames themself." },
              { from: "api", to: "primary", label: "UPDATE users", note: "Primary writes locally…" },
              { from: "primary", to: "replica", label: "WAL ship", note: "…and waits for the replica to confirm.", tone: "info" },
              { from: "replica", to: "primary", label: "ACK", note: "Replica has the change durably.", tone: "good" },
              { from: "primary", to: "api", label: "OK", note: "Only now does the commit return.", tone: "good" },
              { from: "user", to: "api", label: "GET /me → replica", note: "Any replica read now sees the update.", tone: "good" },
            ],
            outcome: { tone: "warn", text: "no stale read, but every write pays a cross-node round trip — and stalls if the replica is down." },
            stats: [{ label: "Write latency", value: "12ms", tone: "warn" }, { label: "Saw own write", value: "yes", tone: "good" }],
          },
        ],
      }}
    />
  ),
  sharding: () => <ShardingDemo />,
  "db-scaling-strategy": () => (
    <ArchDemo
      config={{
        title: "Scaling a database in stages",
        height: 230,
        nodes: [
          { id: "app", label: "API ×N", x: 70, y: 40, layer: 0 },
          { id: "pool", label: "PgBouncer", sub: "pool", x: 210, y: 40, layer: 1, w: 90 },
          { id: "primary", label: "primary", sub: "writes", x: 210, y: 120, layer: 0 },
          { id: "r1", label: "replica", sub: "reads", x: 350, y: 90, layer: 2 },
          { id: "r2", label: "replica", sub: "reads", x: 350, y: 150, layer: 2 },
          { id: "part", label: "jobs_2026_12…", sub: "monthly partitions", x: 210, y: 195, layer: 3, w: 120 },
          { id: "shard", label: "shard 2", sub: "tenants M–Z", x: 70, y: 175, layer: 4 },
        ],
        edges: [
          { from: "app", to: "primary", layer: 0 },
          { from: "app", to: "pool", layer: 1 },
          { from: "pool", to: "primary", layer: 1 },
          { from: "primary", to: "r1", layer: 2, async: true },
          { from: "primary", to: "r2", layer: 2, async: true },
          { from: "primary", to: "part", layer: 3 },
          { from: "app", to: "shard", layer: 4 },
        ],
        layers: [
          { label: "One database", note: "Start simple. Most products never outgrow one well-indexed Postgres.", stats: [{ label: "Complexity", value: "low", tone: "good" }, { label: "Read capacity", value: "1×" }] },
          { label: "Queries + pooling", note: "Fix slow queries and indexes first, then pool connections so 50 app instances do not open 2,000 connections.", stats: [{ label: "Complexity", value: "low", tone: "good" }, { label: "Read capacity", value: "2–10×", tone: "good", hint: "from query fixes alone" }] },
          { label: "Read replicas", note: "Send stale-tolerant reads (search, dashboards) to replicas. Writes and read-your-writes stay on the primary.", stats: [{ label: "Complexity", value: "medium", tone: "warn" }, { label: "Read capacity", value: "+1× per replica", tone: "good" }, { label: "New risk", value: "replication lag", tone: "warn" }] },
          { label: "Partitioning", note: "Partition huge tables by month: queries prune old partitions and dropping a month is instant. Still one database.", stats: [{ label: "Complexity", value: "medium", tone: "warn" }, { label: "Retention", value: "DROP PARTITION", tone: "good" }] },
          { label: "Sharding", note: "Only when one primary's writes or storage are a proven limit: split tenants across databases. Cross-shard queries and transactions get hard.", stats: [{ label: "Complexity", value: "high", tone: "bad" }, { label: "Write capacity", value: "×shards", tone: "good" }, { label: "New risk", value: "cross-shard ops", tone: "bad" }] },
        ],
      }}
    />
  ),

  // ── Day 5 ───────────────────────────────────────────────
  "connection-pooling": () => (
    <EstimatorDemo
      config={{
        title: "Connection budget · instances × pool vs max_connections",
        inputs: [
          { id: "inst", label: "App instances", min: 1, max: 60, step: 1, value: 12 },
          { id: "pool", label: "Pool size per instance", min: 2, max: 50, step: 1, value: 20 },
          { id: "max", label: "Postgres max_connections", min: 100, max: 1000, step: 50, value: 200 },
          { id: "rps", label: "Peak queries / second", min: 100, max: 20000, step: 100, value: 3000, format: fmtNum },
          { id: "ms", label: "Avg query time (ms)", min: 1, max: 100, step: 1, value: 8 },
        ],
        compute: (v) => {
          const total = v.inst * v.pool;
          const needed = (v.rps * v.ms) / 1000; // Little's law
          const over = total > v.max * 0.9;
          const starved = needed > total * 0.85;
          return {
            outputs: [
              { label: "Total connections", value: `${total} / ${v.max}`, tone: over ? "bad" : total > v.max * 0.7 ? "warn" : "good" },
              { label: "Busy at peak", value: `~${Math.ceil(needed)}`, hint: "RPS × query time", tone: starved ? "bad" : "good" },
              { label: "Suggested pool", value: `${Math.max(2, Math.ceil((needed * 1.3) / v.inst))} / instance`, tone: "info" },
            ],
            note: over
              ? "The fleet can open more connections than Postgres allows — new instances will fail to connect during a scale-out. Shrink pools or add PgBouncer."
              : starved
                ? "Requests will queue waiting for a free connection. Speed up queries before raising pool sizes."
                : "Healthy: enough connections for peak load, with headroom below max_connections.",
            tone: over || starved ? "bad" : "good",
          };
        },
      }}
    />
  ),
  "transactions-concurrency": () => (
    <FlowDemo
      config={{
        title: "Two users, one seat left",
        actors: [
          { id: "a", label: "Alice" },
          { id: "db", label: "seats", sub: "available = 1" },
          { id: "b", label: "Bob" },
        ],
        scenarioLabel: "Concurrency control",
        scenarios: [
          {
            id: "none",
            label: "None",
            steps: [
              { from: "a", to: "db", label: "SELECT available → 1", note: "Alice reads 1 seat left." },
              { from: "b", to: "db", label: "SELECT available → 1", note: "Bob reads 1 seat left at the same moment." },
              { from: "a", to: "db", label: "UPDATE available = 0", note: "Alice books.", tone: "good" },
              { from: "b", to: "db", label: "UPDATE available = 0", note: "Bob also books — his read was stale.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "two bookings for one seat (lost update)." },
            stats: [{ label: "Bookings", value: "2 for 1 seat", tone: "bad" }],
          },
          {
            id: "optimistic",
            label: "Optimistic (version)",
            steps: [
              { from: "a", to: "db", label: "SELECT available, version=7", note: "Alice reads seat + version 7." },
              { from: "b", to: "db", label: "SELECT available, version=7", note: "Bob reads version 7 too." },
              { from: "a", to: "db", label: "UPDATE … WHERE version=7", note: "Alice's update matches; version becomes 8.", tone: "good" },
              { from: "b", to: "db", label: "UPDATE … WHERE version=7", note: "Bob's update matches 0 rows — someone changed it.", tone: "warn" },
              { from: "db", to: "b", label: "0 rows → re-read: sold out", note: "Bob's app retries, re-reads and sees no seats.", tone: "good" },
            ],
            outcome: { tone: "good", text: "no locks held; conflicts are detected and retried. Best when conflicts are rare." },
            stats: [{ label: "Bookings", value: "1", tone: "good" }, { label: "Locks held", value: "none", tone: "good" }],
          },
          {
            id: "pessimistic",
            label: "Pessimistic (FOR UPDATE)",
            steps: [
              { from: "a", to: "db", label: "SELECT … FOR UPDATE", note: "Alice locks the row inside her transaction." },
              { from: "b", to: "db", label: "SELECT … FOR UPDATE (waits)", note: "Bob blocks until Alice's transaction ends.", tone: "warn" },
              { from: "a", to: "db", label: "UPDATE available = 0; COMMIT", note: "Alice books and releases the lock.", tone: "good" },
              { from: "db", to: "b", label: "available = 0", note: "Bob's SELECT now returns the fresh value: sold out.", tone: "good" },
            ],
            outcome: { tone: "good", text: "correct, but waiting transactions hold connections — keep them short and never call slow APIs inside." },
            stats: [{ label: "Bookings", value: "1", tone: "good" }, { label: "Locks held", value: "row lock", tone: "warn" }],
          },
        ],
      }}
    />
  ),
  "backups-migrations": () => (
    <StateMachineDemo
      config={{
        title: "Expand and contract · rename users.name → full_name",
        initial: "old",
        height: 200,
        states: [
          { id: "old", label: "name only", x: 60, y: 50, note: "App v1 reads and writes `name`.", tone: "neutral" },
          { id: "expand", label: "add column", x: 180, y: 50, note: "Migration adds nullable `full_name`. v1 ignores it — nothing breaks.", tone: "info" },
          { id: "dual", label: "dual write", x: 310, y: 50, note: "App v2 writes both columns, still reads `name`. Safe to roll back to v1.", tone: "info" },
          { id: "backfill", label: "backfill", x: 310, y: 140, note: "A batched job copies old rows: full_name = name.", tone: "warn" },
          { id: "switch", label: "read new", x: 180, y: 140, note: "App v3 reads `full_name`, still writes both.", tone: "info" },
          { id: "contract", label: "drop old", x: 60, y: 140, note: "Once no version uses `name`, drop it. Rename complete with zero downtime.", tone: "good" },
        ],
        events: [
          { id: "e1", label: "1 · Add column", from: ["old"], to: "expand" },
          { id: "e2", label: "2 · Deploy dual-write", from: ["expand"], to: "dual" },
          { id: "e3", label: "3 · Backfill", from: ["dual"], to: "backfill" },
          { id: "e4", label: "4 · Switch reads", from: ["backfill"], to: "switch" },
          { id: "e5", label: "5 · Drop old column", from: ["switch"], to: "contract" },
          { id: "bad", label: "RENAME COLUMN in one step", from: [], to: "old", rejectNote: "App v1 is still serving traffic and queries `name` — it would start failing the moment the rename runs." },
        ],
      }}
    />
  ),
};

export default function Week3Demo({ sectionId }: { sectionId: string }) {
  const render = week3Demos[sectionId];
  return render ? <div>{render()}</div> : null;
}
