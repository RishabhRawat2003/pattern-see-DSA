"use client";

import type { ReactNode } from "react";
import { ArchDemo } from "./engines/ArchDemo";
import { CompareDemo } from "./engines/CompareDemo";
import { EstimatorDemo, fmtBytes, fmtNum } from "./engines/EstimatorDemo";
import { FlowDemo } from "./engines/FlowDemo";
import { EvictionDemo } from "./EvictionDemo";
import { StampedeDemo } from "./StampedeDemo";

export const week4Demos: Record<string, () => ReactNode> = {
  // ── Day 1 ───────────────────────────────────────────────
  "cache-fundamentals": () => (
    <EstimatorDemo
      config={{
        title: "Hit ratio · what the cache saves",
        inputs: [
          { id: "rps", label: "Read requests / second", min: 100, max: 20000, step: 100, value: 4000, format: fmtNum },
          { id: "hit", label: "Hit ratio (%)", min: 0, max: 99, step: 1, value: 90, format: (v) => `${v}%` },
          { id: "cache", label: "Cache latency (ms)", min: 1, max: 10, step: 1, value: 1 },
          { id: "db", label: "DB latency (ms)", min: 5, max: 200, step: 5, value: 40 },
        ],
        compute: (v) => {
          const h = v.hit / 100;
          const dbQps = v.rps * (1 - h);
          const avg = h * v.cache + (1 - h) * (v.cache + v.db);
          return {
            outputs: [
              { label: "Queries hitting DB", value: `${fmtNum(Math.round(dbQps))}/s`, tone: dbQps > 1000 ? "bad" : dbQps > 400 ? "warn" : "good" },
              { label: "Average latency", value: `${avg.toFixed(1)}ms`, tone: avg > 20 ? "warn" : "good", hint: `miss costs ${v.cache + v.db}ms` },
              { label: "DB load reduction", value: `${Math.round(h * 100)}%`, tone: "info" },
            ],
            note:
              h >= 0.95
                ? "Going from 90% to 99% hits cuts database load by 10×, not 9% — the last few percent matter most."
                : h < 0.5
                  ? "Below 50% hits the cache adds a hop to most requests while barely shielding the database. Check your keys and TTLs."
                  : "Every miss pays the cache lookup plus the database query. Raising the hit ratio shrinks DB load fastest at the top end.",
            tone: h < 0.5 ? "bad" : undefined,
          };
        },
      }}
    />
  ),
  "cache-placement": () => (
    <ArchDemo
      config={{
        title: "Where caches live · request for /jobs/42",
        height: 210,
        nodes: [
          { id: "browser", label: "browser", sub: "HTTP cache", x: 55, y: 105, layer: 0 },
          { id: "cdn", label: "CDN edge", sub: "shared", x: 155, y: 105, layer: 1 },
          { id: "proxy", label: "Nginx", sub: "proxy cache", x: 255, y: 50, layer: 2 },
          { id: "app", label: "API", sub: "in-process LRU", x: 255, y: 150, layer: 3, w: 96 },
          { id: "redis", label: "Redis", sub: "shared cache", x: 365, y: 105, layer: 4 },
          { id: "db", label: "Postgres", sub: "source of truth", x: 365, y: 180, layer: 0, w: 96 },
        ],
        edges: [
          { from: "browser", to: "db", layer: 0, label: "no cache" },
          { from: "browser", to: "cdn", layer: 1 },
          { from: "cdn", to: "proxy", layer: 2 },
          { from: "proxy", to: "app", layer: 3 },
          { from: "app", to: "redis", layer: 4 },
          { from: "redis", to: "db", layer: 4 },
        ],
        layers: [
          { label: "Browser", note: "Cache-Control: max-age lets the browser skip the network entirely. Scope: one user. Invalidation: hard — you wait for expiry.", stats: [{ label: "Latency on hit", value: "0ms", tone: "good" }, { label: "Scope", value: "1 user" }] },
          { label: "+ CDN", note: "Shared edge cache near users for public content. Never cache personalized responses here.", stats: [{ label: "Latency on hit", value: "~15ms", tone: "good" }, { label: "Scope", value: "all users", tone: "warn" }] },
          { label: "+ Reverse proxy", note: "Nginx can cache whole responses in front of the app — useful for expensive public pages.", stats: [{ label: "Latency on hit", value: "~1ms + network" }, { label: "Scope", value: "all users", tone: "warn" }] },
          { label: "+ In-process", note: "A small LRU inside each API instance is the fastest, but every instance holds its own copy and invalidation is per instance.", stats: [{ label: "Latency on hit", value: "~0.01ms", tone: "good" }, { label: "Consistency", value: "per instance", tone: "warn" }] },
          { label: "+ Redis", note: "One shared cache for all instances: invalidate once, everyone sees it. Costs a network hop (~0.5–1ms).", stats: [{ label: "Latency on hit", value: "~1ms", tone: "good" }, { label: "Consistency", value: "shared", tone: "good" }] },
        ],
      }}
    />
  ),
  "redis-fundamentals": () => (
    <CompareDemo
      config={{
        title: "Redis data structures · pick the right one",
        optionLabel: "Use case",
        metrics: [{ label: "Read speed" }, { label: "Memory efficiency" }, { label: "Built-in ordering" }],
        options: [
          {
            id: "string",
            label: "Session (string)",
            scores: [100, 70, 0],
            code: 'SET session:9f2c \'{"userId":7}\' EX 1800\nGET session:9f2c\nEXPIRE session:9f2c 1800   # slide on activity',
            good: ["O(1) get/set", "TTL expires idle sessions"],
            bad: ["Whole value rewritten on change"],
            verdict: "Strings with a TTL are the simplest fit for sessions and cached JSON.",
            tone: "good",
          },
          {
            id: "hash",
            label: "Profile (hash)",
            scores: [95, 90, 0],
            code: "HSET user:7 name Asha city Pune plan pro\nHGET user:7 city\nHINCRBY user:7 logins 1",
            good: ["Read or update single fields", "Compact for small objects"],
            bad: ["TTL applies to the whole key, not fields"],
            verdict: "Hashes fit objects you update field by field.",
            tone: "good",
          },
          {
            id: "zset",
            label: "Leaderboard (sorted set)",
            scores: [90, 60, 100],
            code: "ZINCRBY leaderboard 50 user:7\nZREVRANGE leaderboard 0 9 WITHSCORES   # top 10\nZREVRANK leaderboard user:7            # my rank",
            good: ["Ranked reads in O(log n)", "Atomic score updates"],
            bad: ["Large sets cost memory"],
            verdict: "Sorted sets turn leaderboards, trending lists and priority queues into one-liners.",
            tone: "good",
          },
          {
            id: "stream",
            label: "Event log (stream)",
            scores: [80, 65, 100],
            code: "XADD jobs:events * type viewed jobId 42\nXREADGROUP GROUP workers w1 COUNT 10 STREAMS jobs:events >\nXACK jobs:events workers 1702-0",
            good: ["Consumer groups with acks", "Ordered append-only log"],
            bad: ["Memory-bound; trim with MAXLEN"],
            verdict: "Streams give lightweight queues with acknowledgements — Week 5 goes deeper.",
            tone: "info",
          },
        ],
      }}
    />
  ),

  // ── Day 2 ───────────────────────────────────────────────
  "cache-aside": () => (
    <FlowDemo
      config={{
        title: "Cache-aside · GET /jobs/42",
        actors: [
          { id: "api", label: "API" },
          { id: "redis", label: "Redis" },
          { id: "db", label: "Postgres" },
        ],
        scenarioLabel: "Path",
        scenarios: [
          {
            id: "miss",
            label: "Read · miss",
            steps: [
              { from: "api", to: "redis", label: "GET job:42", note: "Check the cache first." },
              { from: "redis", to: "api", label: "nil (miss)", note: "Not cached yet, or it expired.", tone: "warn" },
              { from: "api", to: "db", label: "SELECT … WHERE id=42", note: "Fall back to the source of truth." },
              { from: "db", to: "api", label: "row", note: "40ms." },
              { from: "api", to: "redis", label: "SET job:42 … EX 300", note: "Store it with a TTL for the next caller.", tone: "good" },
            ],
            outcome: { tone: "info", text: "this request paid the miss penalty; the next 5 minutes of requests will not." },
            stats: [{ label: "Latency", value: "~42ms", tone: "warn" }, { label: "DB queries", value: "1" }],
          },
          {
            id: "hit",
            label: "Read · hit",
            steps: [
              { from: "api", to: "redis", label: "GET job:42", note: "Check the cache first." },
              { from: "redis", to: "api", label: "cached JSON", note: "Served from memory.", tone: "good" },
            ],
            outcome: { tone: "good", text: "no database work at all." },
            stats: [{ label: "Latency", value: "~1ms", tone: "good" }, { label: "DB queries", value: "0", tone: "good" }],
          },
          {
            id: "write",
            label: "Write",
            steps: [
              { from: "api", to: "db", label: "UPDATE jobs SET salary=…", note: "Write the source of truth first." },
              { from: "db", to: "api", label: "OK", note: "Committed.", tone: "good" },
              { from: "api", to: "redis", label: "DEL job:42", note: "Delete, don't update: the next read reloads fresh data. Deletes are idempotent and avoid racing writers.", tone: "good" },
            ],
            outcome: { tone: "good", text: "the next read misses and repopulates the cache with the new salary." },
            stats: [{ label: "Cache", value: "invalidated", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "write-strategies": () => (
    <CompareDemo
      config={{
        title: "Write strategies",
        optionLabel: "Strategy",
        metrics: [
          { label: "Write latency", invert: true },
          { label: "Read freshness" },
          { label: "Durability on cache crash" },
          { label: "Cache pollution", invert: true },
        ],
        options: [
          {
            id: "through",
            label: "Write-through",
            scores: [70, 95, 100, 70],
            code: "await db.update(job);\nawait redis.set(`job:${id}`, json, 'EX', 300);",
            good: ["Cache is always fresh after writes", "DB is still the source of truth"],
            bad: ["Every write pays for two stores", "Caches data that may never be read"],
            verdict: "Good when data is read soon after it is written: profiles, settings.",
            tone: "good",
          },
          {
            id: "back",
            label: "Write-back",
            scores: [10, 95, 20, 70],
            code: "await redis.hincrby('views', jobId, 1);   // fast\n// every 10s a flusher batches counts into Postgres",
            good: ["Very fast writes", "Batches many writes into one"],
            bad: ["A cache crash loses un-flushed writes", "Harder to reason about"],
            verdict: "Only for data you can afford to lose a little of: view counts, analytics. Never balances or orders.",
            tone: "warn",
          },
          {
            id: "around",
            label: "Write-around",
            scores: [40, 60, 100, 10],
            code: "await db.update(job);\nawait redis.del(`job:${id}`);   // next read reloads",
            good: ["Cache holds only data that is actually read", "Simple"],
            bad: ["First read after a write is a miss"],
            verdict: "The usual partner of cache-aside — the default for most read-heavy APIs.",
            tone: "good",
          },
        ],
      }}
    />
  ),
  "cache-invalidation": () => (
    <FlowDemo
      config={{
        title: "The stale-set race",
        actors: [
          { id: "reader", label: "reader" },
          { id: "redis", label: "Redis" },
          { id: "db", label: "Postgres" },
          { id: "writer", label: "writer" },
        ],
        scenarioLabel: "Protection",
        scenarios: [
          {
            id: "race",
            label: "Plain delete",
            steps: [
              { from: "reader", to: "redis", label: "GET job:42 → miss", note: "Cache is empty." },
              { from: "reader", to: "db", label: "SELECT → salary 50k", note: "Reader gets the OLD value… then is paused (GC, slow network)." },
              { from: "writer", to: "db", label: "UPDATE salary = 60k", note: "Writer commits the new salary.", tone: "good" },
              { from: "writer", to: "redis", label: "DEL job:42", note: "Writer invalidates — the key was empty anyway." },
              { from: "reader", to: "redis", label: "SET job:42 = 50k", note: "Reader wakes up and caches the stale value.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "users see 50k until the TTL expires." },
            stats: [{ label: "Cached value", value: "50k (stale)", tone: "bad" }],
          },
          {
            id: "version",
            label: "Versioned set",
            steps: [
              { from: "reader", to: "redis", label: "GET job:42 → miss", note: "Cache is empty." },
              { from: "reader", to: "db", label: "SELECT → 50k, version 7", note: "Reader gets the old value with its row version." },
              { from: "writer", to: "db", label: "UPDATE … version = 8", note: "Writer bumps the version.", tone: "good" },
              { from: "writer", to: "redis", label: "SET job:42 = 60k v8", note: "Writer stores the new version." },
              { from: "reader", to: "redis", label: "SET if version > cached", note: "v7 < v8, so the stale write is rejected (Lua script / compare).", tone: "good" },
            ],
            outcome: { tone: "good", text: "the cache only ever moves forward in version." },
            stats: [{ label: "Cached value", value: "60k", tone: "good" }],
          },
          {
            id: "delay",
            label: "Delayed double delete",
            steps: [
              { from: "reader", to: "db", label: "SELECT → 50k", note: "Reader holds the old value." },
              { from: "writer", to: "db", label: "UPDATE salary = 60k", note: "Writer commits.", tone: "good" },
              { from: "writer", to: "redis", label: "DEL job:42", note: "First delete." },
              { from: "reader", to: "redis", label: "SET job:42 = 50k", note: "The stale set sneaks in.", tone: "warn" },
              { from: "writer", to: "redis", label: "DEL job:42 (after 500ms)", note: "A second, delayed delete clears it.", tone: "good" },
            ],
            outcome: { tone: "warn", text: "stale for at most ~500ms — a cheap, pragmatic fix with a short TTL as backstop." },
            stats: [{ label: "Stale window", value: "≤ 500ms", tone: "warn" }],
          },
        ],
      }}
    />
  ),

  // ── Day 3 ───────────────────────────────────────────────
  "stampede-protection": () => <StampedeDemo />,
  eviction: () => <EvictionDemo />,
  "redis-deployment": () => (
    <CompareDemo
      config={{
        title: "Redis deployment options",
        optionLabel: "Topology",
        metrics: [
          { label: "Survives node failure" },
          { label: "Scales beyond one node's memory" },
          { label: "Operational simplicity" },
          { label: "Multi-key ops freedom" },
        ],
        options: [
          {
            id: "single",
            label: "Standalone",
            scores: [0, 0, 100, 100],
            good: ["Trivial to run", "All commands work"],
            bad: ["Restart = empty cache (or slow reload)", "One node's memory is the limit"],
            verdict: "Fine for dev and small caches, if the database can survive the cold-start traffic.",
            tone: "warn",
          },
          {
            id: "sentinel",
            label: "Primary + Sentinel",
            scores: [85, 0, 65, 100],
            good: ["Automatic failover to a replica", "Replicas can serve reads"],
            bad: ["Async replication: failover can lose recent writes", "Still one node's memory"],
            verdict: "The common production setup for caches and sessions that fit in one machine.",
            tone: "good",
          },
          {
            id: "cluster",
            label: "Redis Cluster",
            scores: [85, 100, 35, 30],
            code: "# keys are spread over 16,384 hash slots\nMGET user:1 user:2          # CROSSSLOT error\nMGET {user}:1 {user}:2      # hash tags force one slot",
            good: ["Shards data across many primaries", "Failover per shard"],
            bad: ["Multi-key commands need hash tags", "More moving parts"],
            verdict: "Use when data or throughput outgrows one node. Design keys with hash tags for multi-key operations.",
            tone: "info",
          },
        ],
      }}
    />
  ),

  // ── Day 4 ───────────────────────────────────────────────
  "cdn-fundamentals": () => (
    <FlowDemo
      config={{
        title: "CDN · user in Mumbai, origin in Virginia",
        actors: [
          { id: "user", label: "user", sub: "Mumbai" },
          { id: "edge", label: "edge", sub: "Mumbai PoP" },
          { id: "shield", label: "shield", sub: "Singapore" },
          { id: "origin", label: "origin", sub: "us-east-1" },
        ],
        scenarioLabel: "Request",
        scenarios: [
          {
            id: "hit",
            label: "Edge hit",
            steps: [
              { from: "user", to: "edge", label: "GET /app.3f9c.js", note: "DNS routes the user to the nearest point of presence." },
              { from: "edge", to: "user", label: "200 (HIT) · 180 KB", note: "Served from the edge's cache.", tone: "good" },
            ],
            outcome: { tone: "good", text: "~15ms and zero origin load." },
            stats: [{ label: "Latency", value: "~15ms", tone: "good" }, { label: "Origin requests", value: "0", tone: "good" }],
          },
          {
            id: "miss",
            label: "Edge miss",
            steps: [
              { from: "user", to: "edge", label: "GET /app.3f9c.js", note: "Nearest PoP." },
              { from: "edge", to: "shield", label: "MISS → ask shield", note: "Origin shield: one regional tier in front of the origin." },
              { from: "shield", to: "origin", label: "MISS → fetch", note: "Only the shield talks to the origin.", tone: "warn" },
              { from: "origin", to: "shield", label: "200 + Cache-Control", note: "max-age=31536000, immutable." },
              { from: "shield", to: "edge", label: "200 (cached at shield)", note: "Other edges in the region now hit the shield." },
              { from: "edge", to: "user", label: "200 (cached at edge)", note: "Next Mumbai user gets a hit.", tone: "good" },
            ],
            outcome: { tone: "info", text: "first request is slow; every later request in the region is fast." },
            stats: [{ label: "Latency", value: "~280ms", tone: "warn" }, { label: "Origin requests", value: "1" }],
          },
          {
            id: "none",
            label: "No CDN",
            steps: [
              { from: "user", to: "origin", label: "GET /app.3f9c.js", note: "Every request crosses the ocean." },
              { from: "origin", to: "user", label: "200 · 180 KB", note: "~250ms RTT, plus TLS handshakes on new connections.", tone: "warn" },
            ],
            outcome: { tone: "bad", text: "every user worldwide pays transoceanic latency and loads your origin." },
            stats: [{ label: "Latency", value: "~250ms+", tone: "bad" }, { label: "Origin requests", value: "every one", tone: "bad" }],
          },
        ],
      }}
    />
  ),
  "http-caching": () => (
    <CompareDemo
      config={{
        title: "Cache-Control by resource type",
        optionLabel: "Resource",
        metrics: [{ label: "Browser cache time" }, { label: "CDN cache time" }, { label: "Freshness after deploy" }],
        options: [
          {
            id: "bundle",
            label: "app.3f9c.js",
            scores: [100, 100, 100],
            values: ["1 year", "1 year", "instant"],
            code: "Cache-Control: public, max-age=31536000, immutable",
            good: ["Never re-downloaded", "Filename hash changes on every deploy"],
            verdict: "Content-hashed assets can be cached forever: a new deploy references a new filename.",
            tone: "good",
          },
          {
            id: "html",
            label: "index.html",
            scores: [5, 30, 95],
            values: ["revalidate", "60s", "≤ 60s"],
            code: 'Cache-Control: public, no-cache, s-maxage=60\nETag: "v2026-12-18"\n# browser: If-None-Match: "v2026-12-18" → 304 Not Modified',
            good: ["Always points at the latest bundles", "304s avoid resending the body"],
            bad: ["One small round trip per load"],
            verdict: "HTML must revalidate, otherwise users keep loading old bundle names after a deploy.",
            tone: "good",
          },
          {
            id: "api",
            label: "GET /jobs (public)",
            scores: [10, 40, 70],
            values: ["0", "30s", "≤ 30s"],
            code: "Cache-Control: public, max-age=0, s-maxage=30, stale-while-revalidate=60",
            good: ["CDN absorbs traffic spikes", "Serves stale while refreshing"],
            bad: ["Lists up to 30s old"],
            verdict: "Short shared caching on public lists cuts origin load hugely for a little staleness.",
            tone: "info",
          },
          {
            id: "me",
            label: "GET /me",
            scores: [0, 0, 100],
            values: ["never", "never", "always fresh"],
            code: "Cache-Control: private, no-store",
            good: ["No shared cache will keep it"],
            verdict: "Personalized responses are private. Forgetting this header is how one user's data leaks to another.",
            tone: "warn",
          },
        ],
      }}
    />
  ),
  "cdn-security": () => (
    <FlowDemo
      config={{
        title: "Signed URL · download a private resume",
        actors: [
          { id: "user", label: "recruiter" },
          { id: "api", label: "API" },
          { id: "cdn", label: "CDN" },
          { id: "s3", label: "bucket", sub: "private" },
        ],
        scenarioLabel: "Request",
        scenarios: [
          {
            id: "ok",
            label: "Authorized",
            steps: [
              { from: "user", to: "api", label: "GET /applications/88/resume", note: "Logged-in recruiter asks for a file." },
              { from: "api", to: "api", label: "can recruiter see app 88?", note: "Authorization happens in YOUR backend.", tone: "info" },
              { from: "api", to: "user", label: "302 → signed URL (5 min)", note: "URL carries an expiry and an HMAC signature.", tone: "good" },
              { from: "user", to: "cdn", label: "GET …?Expires=…&Signature=…", note: "CDN verifies the signature with the shared key." },
              { from: "cdn", to: "s3", label: "fetch via origin access", note: "Only the CDN can read the private bucket." },
              { from: "cdn", to: "user", label: "200 resume.pdf", note: "Bytes never pass through the API.", tone: "good" },
            ],
            outcome: { tone: "good", text: "fast delivery without making the file public." },
            stats: [{ label: "Access", value: "granted", tone: "good" }, { label: "Link lifetime", value: "5 min" }],
          },
          {
            id: "expired",
            label: "Shared link, later",
            steps: [
              { from: "user", to: "cdn", label: "GET …?Expires=(past)", note: "Someone reuses a link forwarded an hour ago." },
              { from: "cdn", to: "user", label: "403 Forbidden", note: "Signature valid, but expired.", tone: "bad" },
            ],
            outcome: { tone: "good", text: "leaked links stop working quickly." },
            stats: [{ label: "Access", value: "denied", tone: "good" }],
          },
          {
            id: "tamper",
            label: "Tampered path",
            steps: [
              { from: "user", to: "cdn", label: "GET /resumes/89.pdf?Sig=(for 88)", note: "Attacker edits the path to another file." },
              { from: "cdn", to: "user", label: "403 Forbidden", note: "The signature covers the path, so it no longer matches.", tone: "bad" },
            ],
            outcome: { tone: "good", text: "a signature only grants the exact object it was issued for." },
            stats: [{ label: "Access", value: "denied", tone: "good" }],
          },
        ],
      }}
    />
  ),

  // ── Day 5 ───────────────────────────────────────────────
  "object-storage": () => (
    <CompareDemo
      config={{
        title: "Object vs block vs file storage",
        optionLabel: "Type",
        metrics: [{ label: "Scale & durability" }, { label: "Low-latency random I/O" }, { label: "Shared across servers" }, { label: "Cost per GB", invert: true }],
        options: [
          {
            id: "object",
            label: "Object (S3)",
            scores: [100, 15, 100, 10],
            code: "PUT s3://resumes/u/42/9f3a.pdf\n  Content-Type: application/pdf\n  x-amz-meta-owner: 42",
            good: ["Virtually unlimited, 11 nines durability", "HTTP access from anywhere"],
            bad: ["Whole-object writes, no in-place edits", "Tens of ms per request"],
            verdict: "Uploads, media, backups, logs and static assets.",
            tone: "good",
          },
          {
            id: "block",
            label: "Block (EBS)",
            scores: [50, 100, 10, 60],
            good: ["Disk-like, sub-ms I/O", "Databases run on it"],
            bad: ["Attached to one server at a time"],
            verdict: "Database volumes and boot disks.",
            tone: "info",
          },
          {
            id: "file",
            label: "File (EFS/NFS)",
            scores: [60, 55, 90, 85],
            good: ["POSIX paths shared by many servers"],
            bad: ["Costlier; slower than block"],
            verdict: "Legacy apps that need a shared filesystem. Prefer object storage for new designs.",
            tone: "neutral",
          },
        ],
      }}
    />
  ),
  "upload-architecture": () => (
    <FlowDemo
      config={{
        title: "Uploading a 10 MB resume",
        actors: [
          { id: "client", label: "browser" },
          { id: "api", label: "API" },
          { id: "s3", label: "S3" },
          { id: "worker", label: "scanner" },
        ],
        scenarioLabel: "Design",
        scenarios: [
          {
            id: "proxy",
            label: "Proxy through API",
            steps: [
              { from: "client", to: "api", label: "POST /upload (10 MB body)", note: "Bytes flow through your app server.", tone: "warn" },
              { from: "api", to: "s3", label: "PUT object (10 MB)", note: "Memory, bandwidth and a request slot tied up for the whole transfer." },
              { from: "s3", to: "api", label: "200", note: "Done — but slow uploads hold API capacity for seconds." },
              { from: "api", to: "client", label: "201", note: "100 simultaneous uploads = 1 GB through the API.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "the API becomes a bandwidth bottleneck." },
            stats: [{ label: "Bytes via API", value: "10 MB", tone: "bad" }, { label: "API time", value: "seconds", tone: "bad" }],
          },
          {
            id: "presigned",
            label: "Pre-signed URL",
            steps: [
              { from: "client", to: "api", label: "POST /uploads {size, type}", note: "Ask permission first — small JSON request." },
              { from: "api", to: "api", label: "authorize + validate", note: "Check user, size ≤ 10 MB, type = application/pdf. Create a pending DB record.", tone: "info" },
              { from: "api", to: "client", label: "pre-signed PUT URL (5 min)", note: "Scoped to one key, content type and expiry.", tone: "good" },
              { from: "client", to: "s3", label: "PUT 10 MB directly", note: "Bytes go straight to S3.", tone: "good" },
              { from: "s3", to: "worker", label: "ObjectCreated event", note: "Triggers async processing." },
              { from: "worker", to: "api", label: "scan clean → status = ready", note: "Malware scan, then mark the record usable.", tone: "good" },
            ],
            outcome: { tone: "good", text: "the API handles two tiny requests; S3 handles the heavy transfer." },
            stats: [{ label: "Bytes via API", value: "~1 KB", tone: "good" }, { label: "API time", value: "~20ms", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "storage-cost": () => (
    <EstimatorDemo
      config={{
        title: "Resume storage cost · with lifecycle rules",
        inputs: [
          { id: "uploads", label: "Uploads per day", min: 100, max: 200000, step: 100, value: 20000, format: fmtNum },
          { id: "size", label: "Avg file size (KB)", min: 50, max: 5000, step: 50, value: 400, format: (v) => fmtBytes(v * 1000) },
          { id: "hot", label: "Days in standard tier", min: 7, max: 365, step: 1, value: 90 },
          { id: "years", label: "Retention (years)", min: 1, max: 7, step: 1, value: 3 },
        ],
        compute: (v) => {
          const perDay = v.uploads * v.size * 1000;
          const totalDays = v.years * 365;
          const hotDays = Math.min(v.hot, totalDays);
          const hotBytes = perDay * hotDays;
          const coldBytes = perDay * (totalDays - hotDays);
          const gb = 1e9;
          const allStandard = ((hotBytes + coldBytes) / gb) * 0.023;
          const tiered = (hotBytes / gb) * 0.023 + (coldBytes / gb) * 0.004;
          const save = 1 - tiered / allStandard;
          return {
            outputs: [
              { label: "Stored at steady state", value: fmtBytes(hotBytes + coldBytes) },
              { label: "All standard", value: `$${fmtNum(Math.round(allStandard))}/mo`, tone: "warn" },
              { label: "With lifecycle", value: `$${fmtNum(Math.round(tiered))}/mo`, tone: "good", hint: `${Math.round(save * 100)}% cheaper` },
            ],
            note: "Illustrative prices: ~$0.023/GB-month standard vs ~$0.004/GB-month archival. Archive tiers charge more per retrieval, so only move data that is rarely read — and delete it when retention ends.",
          };
        },
      }}
    />
  ),
};

export default function Week4Demo({ sectionId }: { sectionId: string }) {
  const render = week4Demos[sectionId];
  return render ? <div>{render()}</div> : null;
}
