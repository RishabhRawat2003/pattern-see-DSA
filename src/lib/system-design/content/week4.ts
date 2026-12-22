import type { SdDay } from "../types";

export const week4Day1: SdDay = {
  slug: "w4-d1-caching-redis",
  week: 4,
  day: 1,
  title: "Caching fundamentals and Redis",
  summary:
    "Understand what to cache, where to cache it and why cache design needs explicit expiry and invalidation rules.",
  ready: true,
  outcome:
    "Estimate what a cache buys you from its hit ratio, choose the right cache layer, and pick the Redis data structure that fits each job.",
  sections: [
    {
      id: "cache-fundamentals",
      title: "Cache fundamentals",
      lead: "A cache keeps reusable data closer to the caller to avoid repeated computation or database access.",
      bullets: [
        "Hit, miss, hit ratio and miss penalty (the extra time a miss costs).",
        "Caches cut latency and offload the database — both matter.",
        "Hot keys, cold starts and stampedes are the classic cache failure modes.",
        "Cache only data with a clear access pattern and an agreed freshness requirement.",
      ],
      example:
        "At a 95% hit ratio only 1 in 20 requests reaches the database, so 4,000 RPS becomes 200 queries per second.",
    },
    {
      id: "cache-placement",
      title: "Cache placement",
      lead: "Caches exist at many layers, each with different scope and invalidation behaviour.",
      bullets: [
        "Browser cache, CDN, reverse-proxy cache, in-process memory and a shared cache like Redis.",
        "In-process caches are fastest but each instance has its own copy; Redis is shared but one network hop away.",
        "Design cache keys carefully and include tenant or user identity where the data is private.",
        "Cache-Control, ETag and conditional requests let browsers and CDNs cache safely.",
      ],
      example:
        "A public job page can be cached at the CDN for 60s. A user's saved-jobs list must never be cached at a shared layer.",
    },
    {
      id: "redis-fundamentals",
      title: "Redis fundamentals",
      lead: "Redis is an in-memory data store used for caching, ephemeral state and coordination.",
      bullets: [
        "Strings, hashes, lists, sets, sorted sets and streams — each with atomic commands.",
        "Every key can have a TTL; pipelining batches commands into one round trip.",
        "Persistence: RDB snapshots and AOF logging trade durability against speed.",
        "maxmemory plus an eviction policy decides what happens when memory is full.",
        "Know the durability guarantees before treating Redis as a primary database.",
      ],
      example:
        "A leaderboard is a sorted set: ZINCRBY to add points, ZREVRANGE 0 9 for the top ten — both fast at millions of members.",
    },
  ],
  checkpoints: [
    "Calculate database load for a given RPS and hit ratio.",
    "List five cache layers from browser to database.",
    "Pick a Redis structure for sessions, a leaderboard and a job queue.",
    "Explain the difference between RDB and AOF persistence.",
  ],
  interviewQs: [
    "What would you cache in a job portal, where, and for how long?",
    "When is an in-process cache better than Redis?",
    "Would you use Redis as your primary database? Under what conditions?",
  ],
};

export const week4Day2: SdDay = {
  slug: "w4-d2-cache-patterns",
  week: 4,
  day: 2,
  title: "Cache patterns",
  summary: "Choose a cache update strategy based on read/write behaviour and freshness requirements.",
  ready: true,
  outcome:
    "Implement cache-aside correctly, choose between write-through, write-back and write-around, and avoid the race that leaves stale data in the cache.",
  sections: [
    {
      id: "cache-aside",
      title: "Cache-aside / lazy loading",
      lead: "The application checks the cache, loads from the database on a miss, then stores the result.",
      bullets: [
        "Read path: GET key → miss → query DB → SET key with TTL → return.",
        "Write path: update the database, then delete (not update) the cache key.",
        "Always set a TTL as a safety net for missed invalidations.",
        "A cold or expired cache risks a stampede of simultaneous misses.",
        "A good default for read-heavy endpoints.",
      ],
      example:
        "GET /jobs/42 checks job:42 in Redis, falls back to Postgres on a miss, and caches the result for 5 minutes.",
    },
    {
      id: "write-strategies",
      title: "Write-through and write-back",
      lead: "Write-through updates cache and database in the write path; write-back delays the database write and needs stronger failure handling.",
      bullets: [
        "Write-through: cache is always fresh, but every write pays for both stores.",
        "Write-back: writes are fast and batched, but a cache crash can lose data.",
        "Write-around: writes skip the cache; the next read loads fresh data.",
        "Choose by durability, latency and how much data loss you can accept.",
      ],
      example:
        "View counters can use write-back (losing a few views is fine). Account balances must never live only in a cache.",
    },
    {
      id: "cache-invalidation",
      title: "Cache invalidation",
      lead: "Invalidation decides when cached data is no longer safe to serve — a correctness problem, not just a performance detail.",
      bullets: [
        "TTL expiry, explicit deletion and versioned keys (job:42:v7).",
        "Invalidate every related key after a write (job page, company job list, search results).",
        "A slow reader can write an old value back after a writer deletes the key.",
        "Stale-while-revalidate serves slightly old data on purpose while refreshing in the background.",
      ],
      example:
        "A reader misses, reads the old salary, then pauses. A writer updates the DB and deletes the key. The reader resumes and caches the old salary for the full TTL.",
    },
  ],
  checkpoints: [
    "Write the cache-aside read and write paths in pseudocode.",
    "Explain why you delete rather than update the cache on writes.",
    "Pick a write strategy for counters, profiles and payments.",
    "Explain the stale-set race and one way to prevent it.",
  ],
  interviewQs: [
    "Walk through cache-aside. What can go wrong?",
    "When is write-back acceptable?",
    "Users sometimes see old data after editing. How do you debug the cache?",
  ],
};

export const week4Day3: SdDay = {
  slug: "w4-d3-cache-correctness",
  week: 4,
  day: 3,
  title: "Cache correctness and scaling",
  summary: "Prevent common cache failures under concurrent load.",
  ready: true,
  outcome:
    "Protect hot keys from stampedes, choose an eviction policy for an access pattern, and decide how Redis is deployed and what happens when it is down.",
  sections: [
    {
      id: "stampede-protection",
      title: "Stampede and hot-key protection",
      lead: "Many callers may request the same expired or popular key at the same moment.",
      bullets: [
        "Request coalescing (single-flight): one caller loads, everyone else waits for that result.",
        "Distributed locks only when justified — with leases and a plan for lock-holder crashes.",
        "TTL jitter spreads expiry times so keys do not expire together.",
        "Serve stale data while one background refresh runs.",
        "Replicate very hot keys or keep a short local near-cache.",
      ],
      example:
        "The homepage job list expires and 2,000 requests miss at once, sending 2,000 identical queries to Postgres. Single-flight turns that into one.",
    },
    {
      id: "eviction",
      title: "Eviction and memory management",
      lead: "A bounded cache needs a policy for deciding what to remove when it is full.",
      bullets: [
        "LRU evicts the least recently used; LFU the least frequently used; FIFO the oldest inserted.",
        "TTL-based expiry removes entries regardless of memory pressure.",
        "Keys, values and per-key metadata all use memory — small values have large relative overhead.",
        "Large values cost serialization time; compress only when it pays off.",
        "Monitor memory, evictions, hit ratio and latency together.",
      ],
      example:
        "A nightly batch job reads every product once. Under LRU it flushes the hot items out of the cache; LFU keeps them.",
    },
    {
      id: "redis-deployment",
      title: "Redis deployment and reliability",
      lead: "A shared cache is itself a dependency and needs operational planning.",
      bullets: [
        "Standalone, primary/replica with Sentinel for failover, or Redis Cluster for sharding.",
        "Asynchronous replication means a failover can lose recent writes.",
        "Network latency and connection pooling matter at high request rates.",
        "Plan the fallback when Redis is unavailable: go to the DB with limits, or serve degraded.",
        "Never assume cached data is present or perfectly fresh.",
      ],
      example:
        "If Redis dies and every request falls through to Postgres at full rate, the cache outage becomes a database outage. Limit fallback concurrency.",
    },
  ],
  checkpoints: [
    "Explain single-flight loading and TTL jitter.",
    "Pick an eviction policy for a scan-heavy and a hot-key workload.",
    "Compare Sentinel and Cluster.",
    "Describe a safe fallback when Redis is down.",
  ],
  interviewQs: [
    "A celebrity's profile key gets 100k reads per second. What do you do?",
    "LRU or LFU — how do you decide?",
    "Redis just went down. What happens to your system?",
  ],
};

export const week4Day4: SdDay = {
  slug: "w4-d4-cdn-edge",
  week: 4,
  day: 4,
  title: "CDN and edge delivery",
  summary: "Serve static and cacheable content near users to reduce latency and origin load.",
  ready: true,
  outcome:
    "Explain how a CDN serves from the edge, write correct Cache-Control headers, and keep private content out of shared caches.",
  sections: [
    {
      id: "cdn-fundamentals",
      title: "CDN fundamentals",
      lead: "A content delivery network caches content at edge locations close to users.",
      bullets: [
        "Origin server, edge locations (points of presence) and the cache key.",
        "Static assets, images, downloads and cacheable API responses.",
        "Cache hits are served at the edge; misses go back to the origin.",
        "Origin shielding adds a mid-tier cache so many edges do not all hit the origin.",
      ],
      example:
        "A user in Mumbai fetching a 200 KB bundle from a US origin waits ~250ms per round trip. From a Mumbai edge it takes ~15ms.",
    },
    {
      id: "http-caching",
      title: "HTTP caching and invalidation",
      lead: "HTTP headers tell browsers and shared caches what they may store and for how long.",
      bullets: [
        "Cache-Control: max-age (browser), s-maxage (shared caches), public, private, no-store.",
        "ETag and Last-Modified enable conditional requests that return 304 Not Modified.",
        "Versioned filenames (app.3f9c.js) can be cached forever with immutable.",
        "Purging a CDN can be slow and costly — design so you rarely need it.",
      ],
      example:
        "HTML: Cache-Control: no-cache (always revalidate). JS bundles: max-age=31536000, immutable, because the filename changes on every deploy.",
    },
    {
      id: "cdn-security",
      title: "CDN security",
      lead: "Edge delivery must never expose private data or trust untrusted parts of the request in the cache key.",
      bullets: [
        "Private responses need Cache-Control: private or no-store.",
        "Signed URLs and signed cookies grant time-limited access to protected files.",
        "Restrict the origin so only the CDN can reach it, and use TLS on both legs.",
        "Cache poisoning: an unkeyed header changes the response, which is then served to everyone.",
      ],
      example:
        "An account page without Cache-Control is cached by the CDN; the next visitor sees someone else's account. Always mark personalized responses private.",
    },
  ],
  checkpoints: [
    "Explain an edge hit, an edge miss and origin shielding.",
    "Write Cache-Control headers for HTML, a hashed JS bundle and a user profile API.",
    "Explain how ETag revalidation saves bandwidth.",
    "Explain how a signed URL works.",
  ],
  interviewQs: [
    "How would you serve a global single-page app fast?",
    "You deployed a fix but users still get the old JavaScript. Why?",
    "How do you serve private files through a CDN?",
  ],
};

export const week4Day5: SdDay = {
  slug: "w4-d5-object-storage",
  week: 4,
  day: 5,
  title: "Object storage and file handling",
  summary: "Store large files separately from application servers and database rows.",
  ready: true,
  outcome:
    "Choose object, block or file storage, design direct-to-S3 uploads with pre-signed URLs, and control storage cost with lifecycle rules.",
  sections: [
    {
      id: "object-storage",
      title: "Object storage",
      lead: "Object storage keeps files as objects in buckets, each with a key and metadata.",
      bullets: [
        "S3 concepts: bucket, object key, region, storage class and lifecycle rule.",
        "Durability (data not lost) is different from availability (data reachable right now).",
        "Object vs block vs file storage — different access models and costs.",
        "Store file metadata and ownership in the database, the bytes in object storage.",
      ],
      example:
        "A resume upload is stored at s3://resumes/u/42/9f3a.pdf. Postgres stores the key, owner, size and scan status.",
    },
    {
      id: "upload-architecture",
      title: "Upload and download architecture",
      lead: "Move file bytes directly between the client and object storage when you can.",
      bullets: [
        "Pre-signed upload and download URLs grant short-lived access to one object.",
        "Authorize the user in your backend before issuing a signed URL.",
        "Multipart uploads split large files into retryable chunks.",
        "Validate size and type, scan for malware, and keep buckets private.",
        "Put a CDN in front of public or signed content.",
      ],
      example:
        "Proxying a 2 GB video through your Node API ties up memory and bandwidth for minutes. A pre-signed multipart upload sends it straight to S3.",
    },
    {
      id: "storage-cost",
      title: "Retention and cost",
      lead: "Storage cost depends on size, requests, data transfer and how long you keep things.",
      bullets: [
        "Lifecycle policies move old objects to cheaper archival tiers.",
        "Deletion, retention periods and legal holds are requirements, not afterthoughts.",
        "Versioning and backups protect against accidental deletion.",
        "Egress (data leaving the cloud) is often the surprise line on the bill.",
      ],
      example:
        "Resumes older than 90 days are rarely opened. Moving them to an infrequent-access tier cuts their storage cost by about half.",
    },
  ],
  checkpoints: [
    "Explain object vs block vs file storage with a use case for each.",
    "Draw the pre-signed upload flow and say where authorization happens.",
    "Explain why multipart uploads help with large files.",
    "Design a lifecycle rule for uploaded resumes.",
  ],
  interviewQs: [
    "Design file uploads for a job portal: resumes up to 10 MB.",
    "How do you let users download private files without proxying them through your API?",
    "Your storage bill doubled. Where do you look first?",
  ],
};
