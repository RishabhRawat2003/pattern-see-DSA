import type { SdDay } from "../types";

export const week8Day1: SdDay = {
  slug: "w8-d1-design-framework",
  week: 8,
  day: 1,
  title: "System design interview framework",
  summary: "Use a consistent structure for open-ended design problems.",
  ready: true,
  outcome:
    "Run a 45-minute design discussion end to end: clarify scope, estimate scale, define APIs and data, draw the architecture, and go deep on the riskiest part.",
  sections: [
    {
      id: "clarify-requirements",
      title: "Clarify requirements",
      lead: "Start by narrowing the problem before drawing architecture.",
      bullets: [
        "Functional requirements: what users can do — pick the 3–4 core ones.",
        "Non-functional requirements: latency, availability, consistency, durability.",
        "Users, traffic shape, regions and growth assumptions.",
        "Explicitly list what is out of scope.",
        "Confirm success criteria with the interviewer.",
      ],
      example:
        "“Design a URL shortener” → create short links, redirect, optional custom alias and expiry. Out of scope: analytics dashboards and user accounts.",
    },
    {
      id: "estimate-scale",
      title: "Estimate scale",
      lead: "Use rough calculations to identify which components matter.",
      bullets: [
        "Daily active users and requests per user → average and peak QPS.",
        "Read/write ratio decides where caching and replicas matter.",
        "Storage per record × records per day × retention.",
        "Bandwidth for media-heavy systems.",
        "Round numbers aggressively and state assumptions out loud.",
      ],
      example:
        "100M redirects/day ÷ ~100,000 s/day ≈ 1,000 QPS average, ~3,000 at peak. A cache absorbs that easily.",
    },
    {
      id: "apis-data-model",
      title: "APIs and data model",
      lead: "Define the contract and stored entities before scaling them.",
      bullets: [
        "Core endpoints or events, with request and response shapes.",
        "Entities, keys, relationships and indexes.",
        "Pagination, idempotency and authorization.",
        "Choose storage from the access patterns.",
        "Write down the consistency each operation needs.",
      ],
      example:
        "POST /links {url, alias?, expiresAt?} → 201 {code}. GET /:code → 301/302. Table links(code PK, url, owner_id, expires_at).",
    },
    {
      id: "high-level-architecture",
      title: "High-level architecture",
      lead: "Draw the main request path and the supporting asynchronous paths.",
      bullets: [
        "Clients, CDN, load balancer, services, databases and caches.",
        "Queues, workers, object storage and search where needed.",
        "Separate the synchronous user path from background work.",
        "Show data ownership and failure boundaries.",
        "Keep the first version simple; evolve it under load.",
      ],
      example:
        "Start with client → LB → API → Postgres. Add the cache, then the queue, only when the estimates say they are needed.",
    },
    {
      id: "deep-dive",
      title: "Deep dive and trade-offs",
      lead: "Choose the riskiest component and explain how it behaves under scale and failure.",
      bullets: [
        "Bottlenecks and how to scale them.",
        "Failure modes and how the system recovers.",
        "Consistency and data correctness.",
        "Security, privacy and abuse prevention.",
        "Monitoring, cost and alternatives you rejected.",
      ],
      example:
        "For a chat system the deep dive is message ordering and delivery to offline users — not the login page.",
    },
  ],
  checkpoints: [
    "Write functional, non-functional and out-of-scope lists for a prompt.",
    "Estimate QPS and storage for a product in under 3 minutes.",
    "Define the core APIs and tables before drawing boxes.",
    "Pick the riskiest component and explain its failure modes.",
  ],
  interviewQs: [
    "Walk me through how you approach a design question you have never seen.",
    "How do you decide what to deep-dive on?",
    "Your interviewer says “assume 10× the traffic”. What changes first?",
  ],
};

export const week8Day2: SdDay = {
  slug: "w8-d2-url-shortener-chat",
  week: 8,
  day: 2,
  title: "URL shortener and chat",
  summary: "Practice a simple read-heavy system and a real-time messaging system.",
  ready: true,
  outcome:
    "Design short-code generation and fast redirects, then design chat with WebSocket gateways, per-conversation ordering and offline delivery.",
  sections: [
    {
      id: "url-shortener-design",
      title: "URL shortener: requirements and APIs",
      lead: "Create short links, redirect users and optionally track analytics.",
      bullets: [
        "Short code generation: counter + Base62, random IDs, or hashing — and collisions.",
        "Custom aliases need a uniqueness check.",
        "301 (cacheable) vs 302 (trackable) redirects.",
        "Expiration and deletion rules.",
        "Abuse prevention: rate limits and malicious-URL scanning.",
      ],
      example:
        "7 Base62 characters give 62⁷ ≈ 3.5 trillion codes — enough for 100M links/day for 95 years.",
    },
    {
      id: "url-shortener-scaling",
      title: "URL shortener: data and scaling",
      lead: "Optimize the redirect path for low latency and high read volume.",
      bullets: [
        "Key-value lookup by short code.",
        "Cache popular codes; reads outnumber writes ~100:1.",
        "Replicate or shard by code for very large scale.",
        "Record analytics asynchronously — never on the redirect path.",
        "Handle hot links and bot traffic.",
      ],
      example:
        "A viral link gets 50k clicks/s. It lives in Redis and the CDN; click events stream to a queue for analytics.",
    },
    {
      id: "chat-realtime",
      title: "Chat: real-time delivery",
      lead: "Deliver messages quickly to online users while preserving conversation integrity.",
      bullets: [
        "WebSocket gateways hold persistent connections.",
        "A presence service tracks which gateway each user is on.",
        "Route messages between gateways with pub/sub.",
        "Offline users get push notifications and fetch history on reconnect.",
        "Handle reconnects without losing or duplicating messages.",
      ],
      example:
        "Asha (gateway 3) messages Ravi (gateway 7): store the message, look up Ravi's gateway, publish to gateway 7, push to his socket.",
    },
    {
      id: "chat-storage",
      title: "Chat: storage and ordering",
      lead: "Store messages durably and present them in a sensible order.",
      bullets: [
        "Conversation ID, message ID and sequence number per conversation.",
        "Order per conversation is what matters — not global order.",
        "Client message IDs make retried sends idempotent.",
        "Read receipts and unread counts.",
        "Paginate history by cursor, newest first.",
      ],
      example:
        "The client sends clientMsgId = uuid. A retry after a flaky network returns the same stored message instead of creating a duplicate.",
    },
    {
      id: "chat-scale",
      title: "Chat: scale and reliability",
      lead: "Plan for many connections, large groups and partial failures.",
      bullets: [
        "Shard storage by conversation ID.",
        "Large groups: fan-out on read or tiered fan-out.",
        "Backpressure for slow clients.",
        "Moderation, spam and rate limits.",
        "Monitor delivery latency and failed deliveries.",
      ],
      example:
        "A 50,000-member channel can't push every message to every member synchronously; members fetch recent messages when they open it.",
    },
  ],
  checkpoints: [
    "Compare counter, random and hash-based short code generation.",
    "Explain why analytics are recorded asynchronously.",
    "Trace a message from sender to an online and an offline recipient.",
    "Explain per-conversation sequence numbers and idempotent sends.",
  ],
  interviewQs: [
    "Design a URL shortener for 100M new links a day.",
    "301 or 302 for redirects — what changes?",
    "Design WhatsApp-style one-to-one and group chat.",
  ],
};

export const week8Day3: SdDay = {
  slug: "w8-d3-video-feed",
  week: 8,
  day: 3,
  title: "Video platform and social feed",
  summary: "Practice media-heavy systems and personalized feed generation.",
  ready: true,
  outcome:
    "Design a video upload-to-playback pipeline with adaptive streaming, and choose fan-out on write, on read, or a hybrid for a social feed.",
  sections: [
    {
      id: "video-upload",
      title: "Video: upload and processing",
      lead: "Accept large uploads and process them asynchronously.",
      bullets: [
        "Resumable multipart uploads straight to object storage.",
        "A transcoding pipeline produces multiple resolutions and formats.",
        "Thumbnails, metadata extraction and content moderation.",
        "A processing state machine with retries.",
        "Make the video visible only after processing succeeds.",
      ],
      example:
        "A 2 GB upload lands in S3; an event starts a DAG: probe → transcode 1080p/720p/480p in parallel → thumbnails → moderation → publish.",
    },
    {
      id: "video-playback",
      title: "Video: playback and delivery",
      lead: "Serve video efficiently to users on different devices and networks.",
      bullets: [
        "Adaptive bitrate streaming (HLS, DASH) with short segments.",
        "A manifest lists the renditions; the player switches based on bandwidth.",
        "CDN delivery and edge caching of segments.",
        "Signed URLs for private content.",
        "Analytics, watch history and recommendations, captured asynchronously.",
      ],
      example:
        "On a train the player drops from 1080p to 480p segments instead of buffering, then climbs back as bandwidth recovers.",
    },
    {
      id: "feed-generation",
      title: "Social feed: feed generation",
      lead: "Build personalized feeds from posts by followed accounts.",
      bullets: [
        "Fan-out on write: push post IDs into followers' feeds at post time.",
        "Fan-out on read: gather posts from followed accounts at read time.",
        "Hybrid: push for normal users, pull for celebrities.",
        "Ranking, freshness and cursor pagination.",
        "Feed caches with a bounded length per user.",
      ],
      example:
        "A user with 200 followers posts: 200 cheap writes. A celebrity with 50M followers posts: their posts are merged in at read time instead.",
    },
    {
      id: "feed-engagement",
      title: "Social feed: media and engagement",
      lead: "Handle media, likes, comments and counters at scale.",
      bullets: [
        "Image storage and CDN delivery with resized variants.",
        "Like and comment idempotency (one like per user per post).",
        "Counter aggregation: sharded counters or async rollups.",
        "Notification events.",
        "Privacy, blocking, moderation and abuse controls.",
      ],
      example:
        "A viral post gets 20k likes/s. Increment a sharded counter in Redis and roll it into Postgres every few seconds — the exact number can lag briefly.",
    },
  ],
  checkpoints: [
    "Draw the video pipeline from upload to publish.",
    "Explain how adaptive bitrate streaming works.",
    "Compare fan-out on write vs on read with numbers.",
    "Design a like counter that survives a viral post.",
  ],
  interviewQs: [
    "Design YouTube's upload and playback path.",
    "Design the Instagram home feed.",
    "How do you handle a celebrity with 100M followers posting?",
  ],
};

export const week8Day4: SdDay = {
  slug: "w8-d4-ride-booking",
  week: 8,
  day: 4,
  title: "Ride booking system",
  summary: "Practice a location-heavy, real-time and state-driven system.",
  ready: true,
  outcome:
    "Index driver locations for nearby search, match riders without double-assigning drivers, and model the trip as a state machine with payments.",
  sections: [
    {
      id: "ride-matching",
      title: "Location and matching",
      lead: "Find nearby drivers quickly and fairly.",
      bullets: [
        "Driver location updates every few seconds — a write-heavy stream.",
        "Geospatial indexing: geohash, quadtrees or H3 cells.",
        "Search the rider's cell plus neighbours; expand the radius if empty.",
        "Rank by ETA, availability and rating.",
        "Offer one driver at a time with a timeout; reserve atomically to avoid double assignment.",
      ],
      example:
        "500k drivers × 1 update / 4s = 125k writes/s. Keep live locations in memory (Redis GEO) keyed by cell, not in Postgres.",
    },
    {
      id: "trip-lifecycle",
      title: "Trip lifecycle and payments",
      lead: "Manage booking state transitions and payment reliably.",
      bullets: [
        "Requested, matched, driver arriving, in progress, completed, cancelled.",
        "Real-time updates to rider and driver apps.",
        "Fare estimate before, final fare after the trip.",
        "Payment authorization up front, capture at the end, refunds on disputes.",
        "Audit trail of every state change.",
      ],
      example:
        "The rider cancels while the driver taps “arrived”. The state machine accepts only the first valid transition; the second is rejected.",
    },
  ],
  checkpoints: [
    "Estimate location update throughput.",
    "Explain geohash cells and neighbour search.",
    "Prevent two riders from being assigned the same driver.",
    "Draw the trip state machine with payment steps.",
  ],
  interviewQs: [
    "Design Uber's driver matching.",
    "How do you store and query millions of moving locations?",
    "What happens if the driver's phone loses connection mid-trip?",
  ],
};

export const week8Day5: SdDay = {
  slug: "w8-d5-job-portal",
  week: 8,
  day: 5,
  title: "Job portal capstone",
  summary: "Apply the full roadmap to a job-aggregation portal.",
  ready: true,
  outcome:
    "Design a production job portal end to end: scraping ingestion, search and ranking, and user-visible progress for background work.",
  sections: [
    {
      id: "jp-ingestion",
      title: "Job ingestion pipeline",
      lead: "Collect and normalize jobs from many external sources reliably.",
      bullets: [
        "Source registry, scheduler and per-source rate limits.",
        "Fetch, parse, normalize and deduplicate stages.",
        "Raw snapshots for replay; parser versions for debugging.",
        "Queue-based workers with retries and a DLQ.",
        "Source health monitoring and failure alerts.",
      ],
      example:
        "500 sources daily. A source returning 0 jobs for two runs triggers an alert — its HTML probably changed.",
    },
    {
      id: "jp-search",
      title: "Search, filtering and user experience",
      lead: "Make large job datasets searchable and responsive.",
      bullets: [
        "A search index (OpenSearch / Elasticsearch / Postgres FTS) fed from the source of truth.",
        "Filters, facets, sorting and cursor pagination.",
        "Freshness: expire jobs that disappear from their source.",
        "Ranking and relevance signals.",
        "Cache common queries.",
      ],
      example:
        "“remote backend node” with filters city=any, posted<7d returns in 80ms from the index; Postgres stays the source of truth.",
    },
    {
      id: "jp-progress",
      title: "Progress tracking and background processing",
      lead: "Show users meaningful progress for long-running tasks.",
      bullets: [
        "Job status records with progress percentages.",
        "Real-time updates via SSE or WebSockets.",
        "Retries, partial failures and resumable work.",
        "Notifications on completion.",
        "Metrics for queue age, throughput and failures.",
      ],
      example:
        "A user's “import my LinkedIn applications” job streams progress over SSE: 120 of 300 imported, 3 failed (retrying).",
    },
  ],
  checkpoints: [
    "Draw the ingestion pipeline with replay and dedupe.",
    "Explain why search uses an index fed from the source of truth.",
    "Design a progress API for a long-running import.",
    "List the top five metrics you would dashboard.",
  ],
  interviewQs: [
    "Design a job aggregator that scrapes 500 sites and serves search.",
    "How do you keep search results fresh when jobs disappear?",
    "How do you show progress for a 10-minute background job?",
  ],
};
