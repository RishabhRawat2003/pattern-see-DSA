"use client";

import type { ReactNode } from "react";
import { ArchDemo } from "./engines/ArchDemo";
import { CompareDemo } from "./engines/CompareDemo";
import { EstimatorDemo, fmtBytes, fmtNum } from "./engines/EstimatorDemo";
import { FlowDemo } from "./engines/FlowDemo";
import { StateMachineDemo } from "./engines/StateMachineDemo";
import { GeoMatchDemo } from "./GeoMatchDemo";
import { ShortCodeDemo } from "./ShortCodeDemo";

export const week8Demos: Record<string, () => ReactNode> = {
  // ── Day 1 · framework ───────────────────────────────────
  "clarify-requirements": () => (
    <CompareDemo
      config={{
        title: "“Design a URL shortener” · scoping the first 5 minutes",
        optionLabel: "List",
        metrics: [{ label: "Shapes the architecture" }, { label: "Time to agree" }],
        options: [
          {
            id: "fr",
            label: "Functional",
            scores: [80, 70],
            code: "✓ create short link (optional custom alias)\n✓ redirect short → long\n✓ optional expiry\n? click analytics → ask: real-time or daily?",
            verdict: "Pick the 3–4 core user actions. Ask instead of assuming on anything that changes the design.",
            tone: "good",
          },
          {
            id: "nfr",
            label: "Non-functional",
            scores: [100, 60],
            code: "redirect p99 < 50ms  · 99.99% available for redirects\n100M new links/day · reads ≫ writes (≈100:1)\nlinks never silently change destination",
            verdict: "Latency, availability and read/write ratio decide caching, replication and storage — state them as numbers.",
            tone: "good",
          },
          {
            id: "oos",
            label: "Out of scope",
            scores: [60, 95],
            code: "✗ user accounts and dashboards\n✗ link editing\n✗ QR codes, A/B redirects",
            verdict: "Saying what you won't build buys time for the deep dive that matters.",
            tone: "info",
          },
        ],
      }}
    />
  ),
  "estimate-scale": () => (
    <EstimatorDemo
      config={{
        title: "Back-of-the-envelope · URL shortener",
        inputs: [
          { id: "writes", label: "New links / day", min: 1_000_000, max: 1_000_000_000, step: 1_000_000, value: 100_000_000, format: fmtNum },
          { id: "ratio", label: "Reads per write", min: 1, max: 1000, step: 1, value: 100 },
          { id: "bytes", label: "Bytes per record", min: 100, max: 2000, step: 50, value: 500, format: (v) => fmtBytes(v) },
          { id: "years", label: "Retention (years)", min: 1, max: 10, step: 1, value: 5 },
        ],
        compute: (v) => {
          const wqps = v.writes / 86_400;
          const rqps = wqps * v.ratio;
          const storage = v.writes * 365 * v.years * v.bytes;
          const hot = v.writes * 30 * v.bytes * 0.2; // 20% of last month's links are hot
          return {
            outputs: [
              { label: "Write QPS (avg → peak)", value: `${fmtNum(Math.round(wqps))} → ${fmtNum(Math.round(wqps * 3))}` },
              { label: "Read QPS (avg → peak)", value: `${fmtNum(Math.round(rqps))} → ${fmtNum(Math.round(rqps * 3))}`, tone: rqps * 3 > 100_000 ? "warn" : "neutral" },
              { label: "Storage", value: fmtBytes(storage), tone: storage > 1e14 ? "warn" : "neutral", hint: `cache hot set ≈ ${fmtBytes(hot)}` },
            ],
            note:
              rqps * 3 > 100_000
                ? "Reads dominate: a cache in front of a key-value store plus CDN redirects carry this. Storage grows to shard territory over the years."
                : "A cache and one well-provisioned database handle this; shard by code later if storage keeps growing.",
          };
        },
      }}
    />
  ),
  "apis-data-model": () => (
    <CompareDemo
      config={{
        title: "API and data contract",
        optionLabel: "Piece",
        metrics: [{ label: "Hot path" }, { label: "Needs strong consistency" }],
        options: [
          {
            id: "create",
            label: "POST /links",
            scores: [20, 90],
            code: "POST /links\nIdempotency-Key: 3f1c…\n{ \"url\": \"https://…\", \"alias\": \"pune-jobs\", \"expiresAt\": \"2027-01-31\" }\n→ 201 { \"code\": \"pune-jobs\", \"shortUrl\": \"https://sho.rt/pune-jobs\" }\n→ 409 if alias taken",
            verdict: "Write path: validate URL, check alias uniqueness atomically, idempotent on retry.",
            tone: "info",
          },
          {
            id: "redirect",
            label: "GET /:code",
            scores: [100, 30],
            code: "GET /pune-jobs\n→ 302 Location: https://…   (or 301 if analytics not needed)\n→ 404 / 410 Gone if expired",
            verdict: "Read path: one key lookup, cacheable, must be fast and highly available.",
            tone: "good",
          },
          {
            id: "table",
            label: "links table",
            scores: [100, 60],
            code: "links(\n  code        varchar(16) PRIMARY KEY,\n  url         text NOT NULL,\n  owner_id    bigint,\n  created_at  timestamptz NOT NULL,\n  expires_at  timestamptz\n)\n-- access pattern: get by code. That's it → KV-friendly.",
            verdict: "A single access pattern (by code) means almost any KV or relational store works; shard by code if needed.",
            tone: "good",
          },
        ],
      }}
    />
  ),
  "high-level-architecture": () => (
    <ArchDemo
      config={{
        title: "URL shortener · evolve the design",
        height: 210,
        nodes: [
          { id: "client", label: "client", x: 50, y: 105, layer: 0 },
          { id: "lb", label: "LB", x: 145, y: 105, layer: 0, w: 60 },
          { id: "api", label: "API", x: 240, y: 105, layer: 0, w: 70 },
          { id: "db", label: "DB", sub: "links", x: 360, y: 105, layer: 0, w: 70 },
          { id: "cache", label: "Redis", sub: "hot codes", x: 300, y: 35, layer: 1, w: 80 },
          { id: "cdn", label: "CDN", sub: "301s", x: 95, y: 35, layer: 2, w: 70 },
          { id: "q", label: "click queue", x: 240, y: 180, layer: 3, w: 90 },
          { id: "an", label: "analytics", x: 360, y: 180, layer: 3, w: 80 },
        ],
        edges: [
          { from: "client", to: "lb", layer: 0 },
          { from: "lb", to: "api", layer: 0 },
          { from: "api", to: "db", layer: 0 },
          { from: "api", to: "cache", layer: 1 },
          { from: "client", to: "cdn", layer: 2 },
          { from: "api", to: "q", layer: 3, async: true },
          { from: "q", to: "an", layer: 3, async: true },
        ],
        layers: [
          { label: "v1", note: "Simplest thing that works: stateless API behind a load balancer and one database.", stats: [{ label: "Redirect p99", value: "~15ms" }, { label: "Max read QPS", value: "~5k", tone: "warn" }] },
          { label: "+ Cache", note: "Cache-aside on code → URL. Reads are ~100× writes and a small hot set dominates, so the hit ratio is very high.", stats: [{ label: "Redirect p99", value: "~3ms", tone: "good" }, { label: "Max read QPS", value: "~100k", tone: "good" }] },
          { label: "+ CDN", note: "Permanent (301) links can be served from the edge. Trade-off: the edge answers, so you lose per-click visibility.", stats: [{ label: "Origin load", value: "−80%", tone: "good" }] },
          { label: "+ Async analytics", note: "Redirects emit click events to a queue; analytics consumes them. The redirect never waits for analytics.", stats: [{ label: "Redirect path", value: "unchanged", tone: "good" }] },
        ],
      }}
    />
  ),
  "deep-dive": () => (
    <CompareDemo
      config={{
        title: "Where to spend the deep-dive minutes",
        optionLabel: "System",
        metrics: [{ label: "Risk to correctness" }, { label: "Risk to scale" }],
        options: [
          { id: "url", label: "URL shortener", scores: [40, 90], code: "→ code generation & collisions\n→ hot-link caching\n→ abuse (phishing links)", verdict: "The hard part is the read path at scale and abuse, not the CRUD.", tone: "info" },
          { id: "chat", label: "Chat", scores: [80, 85], code: "→ ordering per conversation\n→ delivery to offline users, reconnects\n→ large groups fan-out", verdict: "Correctness of delivery and order matters more than raw throughput.", tone: "info" },
          { id: "pay", label: "Payments", scores: [100, 40], code: "→ idempotency & double charges\n→ reconciliation with the provider\n→ unknown outcomes on timeout", verdict: "Money: correctness beats latency every time.", tone: "warn" },
          { id: "ride", label: "Ride matching", scores: [70, 90], code: "→ location write throughput\n→ nearest-driver search\n→ no double assignment", verdict: "Real-time geo writes and atomic reservations.", tone: "info" },
        ],
      }}
    />
  ),

  // ── Day 2 · URL shortener + chat ────────────────────────
  "url-shortener-design": () => <ShortCodeDemo />,
  "url-shortener-scaling": () => (
    <FlowDemo
      config={{
        title: "GET sho.rt/pune-jobs",
        actors: [
          { id: "user", label: "browser" },
          { id: "api", label: "redirect svc" },
          { id: "cache", label: "Redis" },
          { id: "db", label: "DB" },
          { id: "q", label: "click queue" },
        ],
        scenarioLabel: "Case",
        scenarios: [
          {
            id: "hit",
            label: "Hot link",
            steps: [
              { from: "user", to: "api", label: "GET /pune-jobs", note: "Viral link, 50k clicks/s." },
              { from: "api", to: "cache", label: "GET code:pune-jobs", note: "Hot keys stay in cache.", tone: "good" },
              { from: "api", to: "q", label: "emit click (fire & forget)", note: "Analytics off the hot path.", tone: "info" },
              { from: "api", to: "user", label: "302 Location: …", note: "~3ms.", tone: "good" },
            ],
            outcome: { tone: "good", text: "database untouched; analytics catch up asynchronously." },
            stats: [{ label: "Latency", value: "~3ms", tone: "good" }, { label: "DB reads", value: "0", tone: "good" }],
          },
          {
            id: "miss",
            label: "Cold link",
            steps: [
              { from: "user", to: "api", label: "GET /x7Kp2Qa", note: "Link from two years ago." },
              { from: "api", to: "cache", label: "GET → miss", note: "Not in cache.", tone: "warn" },
              { from: "api", to: "db", label: "SELECT url WHERE code=…", note: "Primary-key lookup." },
              { from: "api", to: "cache", label: "SET with TTL", note: "Populate for the next click." },
              { from: "api", to: "user", label: "302", note: "~12ms.", tone: "good" },
            ],
            outcome: { tone: "info", text: "a single indexed lookup — cold links are cheap too." },
            stats: [{ label: "Latency", value: "~12ms" }, { label: "DB reads", value: "1" }],
          },
          {
            id: "missing",
            label: "Unknown code (bot)",
            steps: [
              { from: "user", to: "api", label: "GET /aaaaaab", note: "Bots enumerate random codes." },
              { from: "api", to: "cache", label: "GET → miss", note: "Every random code misses…", tone: "warn" },
              { from: "api", to: "db", label: "SELECT → none", note: "…and hits the database.", tone: "bad" },
              { from: "api", to: "cache", label: "SET code:aaaaaab = NULL (60s)", note: "Negative caching + rate limits per IP stop the flood.", tone: "good" },
              { from: "api", to: "user", label: "404", note: "Cheap next time." },
            ],
            outcome: { tone: "warn", text: "cache misses for nonexistent keys need negative caching or a Bloom filter." },
            stats: [{ label: "Protection", value: "negative cache", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "chat-realtime": () => (
    <FlowDemo
      config={{
        title: "Asha sends Ravi a message",
        actors: [
          { id: "asha", label: "Asha" },
          { id: "gw3", label: "gateway 3" },
          { id: "chat", label: "chat svc" },
          { id: "gw7", label: "gateway 7" },
          { id: "ravi", label: "Ravi" },
        ],
        scenarioLabel: "Ravi is",
        scenarios: [
          {
            id: "online",
            label: "Online",
            steps: [
              { from: "asha", to: "gw3", label: "send {clientMsgId, text}", note: "Over Asha's WebSocket." },
              { from: "gw3", to: "chat", label: "persist message", note: "Store first, with seq 41 in the conversation.", tone: "good" },
              { from: "chat", to: "gw3", label: "ack seq 41", note: "Asha sees ✓ sent." },
              { from: "chat", to: "gw7", label: "publish to gateway 7", note: "Presence: Ravi is connected to gateway 7.", tone: "info" },
              { from: "gw7", to: "ravi", label: "deliver seq 41", note: "Pushed over Ravi's socket.", tone: "good" },
              { from: "ravi", to: "gw7", label: "delivered receipt", note: "Asha sees ✓✓." },
            ],
            outcome: { tone: "good", text: "stored once, delivered in ~100ms." },
            stats: [{ label: "Delivery", value: "~100ms", tone: "good" }],
          },
          {
            id: "offline",
            label: "Offline",
            steps: [
              { from: "asha", to: "gw3", label: "send", note: "Same send path." },
              { from: "gw3", to: "chat", label: "persist seq 42", note: "Durable before anything else.", tone: "good" },
              { from: "chat", to: "chat", label: "presence: Ravi offline", note: "No gateway to route to." },
              { from: "chat", to: "ravi", label: "push notification", note: "APNs / FCM wakes the phone.", tone: "info" },
              { from: "ravi", to: "gw7", label: "reconnect: since seq 40", note: "Client asks for everything after its last seen seq." },
              { from: "gw7", to: "ravi", label: "seq 41, 42", note: "Gap filled from storage — nothing lost.", tone: "good" },
            ],
            outcome: { tone: "good", text: "the store is the source of truth; sockets are just a fast path." },
            stats: [{ label: "Messages lost", value: "0", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "chat-storage": () => (
    <CompareDemo
      config={{
        title: "Ordering and storing messages",
        optionLabel: "Ordering by",
        metrics: [{ label: "Correct order in a conversation" }, { label: "Scales across shards" }, { label: "Idempotent sends" }],
        options: [
          {
            id: "clock",
            label: "Client timestamp",
            scores: [20, 90, 0],
            verdict: "Phone clocks are wrong all the time; messages appear out of order.",
            tone: "bad",
          },
          {
            id: "global",
            label: "Global sequence",
            scores: [100, 15, 50],
            verdict: "Correct, but one global counter is a bottleneck nobody needs: order only matters within a conversation.",
            tone: "warn",
          },
          {
            id: "perconv",
            label: "Per-conversation seq",
            scores: [100, 100, 100],
            code: "messages(\n  conversation_id, seq,        -- PK (conversation_id, seq)\n  message_id, client_msg_id,   -- UNIQUE (conversation_id, client_msg_id)\n  sender_id, body, created_at\n)\n-- shard by conversation_id; page: WHERE seq < $cursor ORDER BY seq DESC LIMIT 50",
            good: ["Order where it matters", "Shards cleanly by conversation", "Retries dedupe on client_msg_id"],
            verdict: "Sequence per conversation, sharded by conversation, cursor-paged by seq.",
            tone: "good",
          },
        ],
      }}
    />
  ),
  "chat-scale": () => (
    <EstimatorDemo
      config={{
        title: "Connections and fan-out",
        inputs: [
          { id: "online", label: "Concurrent users", min: 10_000, max: 50_000_000, step: 10_000, value: 5_000_000, format: fmtNum },
          { id: "perGw", label: "Connections per gateway", min: 10_000, max: 500_000, step: 10_000, value: 100_000, format: fmtNum },
          { id: "group", label: "Members in a group", min: 2, max: 100_000, step: 1, value: 500, format: fmtNum },
          { id: "mps", label: "Messages / s in that group", min: 1, max: 200, step: 1, value: 5 },
        ],
        compute: (v) => {
          const gws = Math.ceil(v.online / v.perGw);
          const deliveries = v.group * v.mps;
          return {
            outputs: [
              { label: "Gateway servers", value: fmtNum(gws), hint: "+ headroom for reconnect storms" },
              { label: "Deliveries / s (push)", value: fmtNum(deliveries), tone: deliveries > 100_000 ? "bad" : deliveries > 10_000 ? "warn" : "good" },
              { label: "Group strategy", value: v.group > 5000 ? "pull on open" : "push to all", tone: v.group > 5000 ? "warn" : "good" },
            ],
            note:
              v.group > 5000
                ? "Pushing every message to every member of a huge channel is expensive and mostly wasted. Push a lightweight “new activity” hint and let members fetch on open."
                : "Small groups fan out on write: push each message to every online member's gateway.",
          };
        },
      }}
    />
  ),

  // ── Day 3 · video + feed ────────────────────────────────
  "video-upload": () => (
    <StateMachineDemo
      config={{
        title: "Video processing pipeline",
        initial: "uploading",
        height: 210,
        states: [
          { id: "uploading", label: "uploading", x: 60, y: 50, note: "Resumable multipart upload straight to object storage.", tone: "info" },
          { id: "uploaded", label: "uploaded", x: 190, y: 50, note: "ObjectCreated event starts the pipeline. Video is not visible yet.", tone: "neutral" },
          { id: "transcoding", label: "transcoding", x: 330, y: 50, note: "1080p / 720p / 480p / audio renditions in parallel, plus thumbnails.", tone: "warn" },
          { id: "moderation", label: "moderation", x: 330, y: 160, note: "Automated checks for policy violations.", tone: "warn" },
          { id: "published", label: "published", x: 190, y: 160, note: "Manifest written; video visible and streamable.", tone: "good" },
          { id: "failed", label: "failed", x: 60, y: 160, note: "Corrupt file or exhausted retries. Uploader is notified with a reason.", tone: "bad" },
        ],
        events: [
          { id: "done", label: "Upload complete", from: ["uploading"], to: "uploaded" },
          { id: "start", label: "Start transcode", from: ["uploaded"], to: "transcoding" },
          { id: "retry", label: "Worker crash → retry", from: ["transcoding"], to: "transcoding", note: "Each rendition is an idempotent task; only the failed one re-runs." },
          { id: "tdone", label: "All renditions done", from: ["transcoding"], to: "moderation" },
          { id: "ok", label: "Passes moderation", from: ["moderation"], to: "published" },
          { id: "bad", label: "Corrupt / rejected", from: ["uploaded", "transcoding", "moderation"], to: "failed" },
        ],
      }}
    />
  ),
  "video-playback": () => (
    <FlowDemo
      config={{
        title: "Adaptive bitrate on a train",
        actors: [
          { id: "player", label: "player" },
          { id: "cdn", label: "CDN edge" },
          { id: "origin", label: "origin", sub: "S3" },
        ],
        scenarioLabel: "Session",
        scenarios: [
          {
            id: "abr",
            label: "HLS playback",
            steps: [
              { from: "player", to: "cdn", label: "GET master.m3u8", note: "Manifest lists 1080p / 720p / 480p playlists." },
              { from: "player", to: "cdn", label: "GET 1080p/seg_001.ts", note: "Good Wi-Fi: start high. Segments are ~4s each.", tone: "good" },
              { from: "player", to: "player", label: "bandwidth drops to 1.5 Mbps", note: "Train enters a tunnel; buffer is draining.", tone: "warn" },
              { from: "player", to: "cdn", label: "GET 480p/seg_002.ts", note: "Switch down at the next segment boundary instead of stalling.", tone: "good" },
              { from: "cdn", to: "origin", label: "MISS 480p/seg_002", note: "Rare rendition fetched once, then cached at the edge." },
              { from: "player", to: "cdn", label: "GET 720p/seg_003.ts", note: "Bandwidth recovers; climb back up.", tone: "good" },
            ],
            outcome: { tone: "good", text: "quality adapts per segment; playback never stops." },
            stats: [{ label: "Rebuffering", value: "0s", tone: "good" }, { label: "Served from edge", value: "~98%", tone: "good" }],
          },
          {
            id: "single",
            label: "Single MP4",
            steps: [
              { from: "player", to: "cdn", label: "GET video_1080p.mp4", note: "One file, one quality." },
              { from: "player", to: "player", label: "bandwidth drops", note: "Can't switch quality.", tone: "warn" },
              { from: "player", to: "player", label: "buffering…", note: "The video stalls until enough 1080p data arrives.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "one bitrate can't fit every network." },
            stats: [{ label: "Rebuffering", value: "frequent", tone: "bad" }],
          },
        ],
      }}
    />
  ),
  "feed-generation": () => (
    <CompareDemo
      config={{
        title: "Building the home feed",
        optionLabel: "Strategy",
        metrics: [
          { label: "Feed read latency", invert: true },
          { label: "Write cost per post", invert: true },
          { label: "Celebrity handling" },
          { label: "Wasted work (inactive users)", invert: true },
        ],
        options: [
          {
            id: "push",
            label: "Fan-out on write",
            scores: [5, 80, 10, 80],
            values: ["~5ms (precomputed)", "1 write per follower", "50M writes per post!", "high"],
            code: "on post(author):\n  for f in followers(author): LPUSH feed:{f} post_id; LTRIM feed:{f} 0 799",
            verdict: "Fast reads, but a celebrity post triggers tens of millions of writes.",
            tone: "warn",
          },
          {
            id: "pull",
            label: "Fan-out on read",
            scores: [90, 5, 90, 5],
            values: ["~300ms (merge N lists)", "1 write", "fine", "none"],
            code: "on read(user):\n  merge(latest_posts(a) for a in following(user)) → rank → page",
            verdict: "Cheap writes, slow reads for users following thousands of accounts.",
            tone: "warn",
          },
          {
            id: "hybrid",
            label: "Hybrid",
            scores: [15, 20, 90, 25],
            values: ["~20ms", "push for normal users", "pulled at read time", "low"],
            code: "push posts from accounts with < 100k followers\npull & merge posts from followed celebrities at read time\nskip fan-out for users inactive > 30 days",
            verdict: "What large feeds do in practice: precompute for most, merge celebrities on read.",
            tone: "good",
          },
        ],
      }}
    />
  ),
  "feed-engagement": () => (
    <FlowDemo
      config={{
        title: "20,000 likes per second on one post",
        actors: [
          { id: "users", label: "users" },
          { id: "api", label: "likes API" },
          { id: "redis", label: "Redis" },
          { id: "db", label: "Postgres" },
        ],
        scenarioLabel: "Counter",
        scenarios: [
          {
            id: "row",
            label: "UPDATE one row",
            steps: [
              { from: "users", to: "api", label: "POST /posts/9/like ×20k/s", note: "Viral post." },
              { from: "api", to: "db", label: "UPDATE posts SET likes = likes + 1", note: "Every like locks the same row.", tone: "warn" },
              { from: "db", to: "api", label: "lock waits, timeouts", note: "Row-lock contention serializes all writers.", tone: "bad" },
            ],
            outcome: { tone: "bad", text: "one hot row becomes the bottleneck for the whole site." },
            stats: [{ label: "Throughput", value: "~1–2k/s max", tone: "bad" }],
          },
          {
            id: "sharded",
            label: "Idempotent + sharded",
            steps: [
              { from: "users", to: "api", label: "POST /posts/9/like", note: "Same traffic." },
              { from: "api", to: "redis", label: "SADD likes:9 user_7", note: "Set membership makes a double-tap a no-op (idempotent).", tone: "good" },
              { from: "api", to: "redis", label: "INCR likes:9:shard:{rand 0..15}", note: "Spread increments over 16 counter keys.", tone: "good" },
              { from: "redis", to: "db", label: "flush every 5s", note: "A job sums shards and writes the total + like rows in batches." },
              { from: "api", to: "users", label: "count ≈ sum(shards)", note: "Display count can lag by a few seconds — acceptable.", tone: "info" },
            ],
            outcome: { tone: "good", text: "no hot row, no double likes, eventually exact counts." },
            stats: [{ label: "Throughput", value: "100k+/s", tone: "good" }, { label: "Count freshness", value: "≤ 5s lag", tone: "warn" }],
          },
        ],
      }}
    />
  ),

  // ── Day 4 · ride booking ────────────────────────────────
  "ride-matching": () => <GeoMatchDemo />,
  "trip-lifecycle": () => (
    <StateMachineDemo
      config={{
        title: "Trip state machine",
        initial: "requested",
        height: 220,
        states: [
          { id: "requested", label: "requested", x: 60, y: 50, note: "Fare estimate shown; payment pre-authorized.", tone: "info" },
          { id: "matched", label: "matched", x: 190, y: 50, note: "Driver atomically reserved (SET driver:42 trip:9 NX).", tone: "info" },
          { id: "arriving", label: "driver arriving", x: 330, y: 50, note: "Live location streamed to the rider every few seconds.", tone: "info" },
          { id: "progress", label: "in progress", x: 330, y: 160, note: "Route recorded for the final fare.", tone: "warn" },
          { id: "completed", label: "completed", x: 190, y: 160, note: "Final fare computed; payment captured idempotently.", tone: "good" },
          { id: "cancelled", label: "cancelled", x: 60, y: 160, note: "Driver released; cancellation fee rules applied; pre-auth voided.", tone: "neutral" },
        ],
        events: [
          { id: "match", label: "Driver accepts", from: ["requested"], to: "matched" },
          { id: "go", label: "Driver en route", from: ["matched"], to: "arriving" },
          { id: "start", label: "Rider picked up", from: ["arriving"], to: "progress" },
          { id: "end", label: "Drop-off", from: ["progress"], to: "completed" },
          { id: "cancel", label: "Rider cancels", from: ["requested", "matched", "arriving"], to: "cancelled", rejectNote: "Once the trip has started it must be ended, not cancelled." },
          { id: "timeout", label: "Driver ignores offer (15s)", from: ["requested"], to: "requested", note: "Offer moves to the next-nearest driver." },
        ],
      }}
    />
  ),

  // ── Day 5 · job portal capstone ─────────────────────────
  "jp-ingestion": () => (
    <ArchDemo
      config={{
        title: "Job portal · ingestion",
        height: 220,
        nodes: [
          { id: "reg", label: "source registry", x: 65, y: 40, layer: 0, w: 104 },
          { id: "sched", label: "scheduler", x: 200, y: 40, layer: 0, w: 90 },
          { id: "fq", label: "fetch queue", x: 330, y: 40, layer: 1, w: 96 },
          { id: "fetch", label: "fetchers", x: 330, y: 115, layer: 1, w: 90 },
          { id: "raw", label: "raw S3", x: 200, y: 115, layer: 2, w: 80 },
          { id: "parse", label: "parsers v14", x: 65, y: 115, layer: 2, w: 96 },
          { id: "norm", label: "normalize + dedupe", x: 100, y: 190, layer: 3, w: 130 },
          { id: "db", label: "Postgres", x: 250, y: 190, layer: 3, w: 84 },
          { id: "dlq", label: "DLQ + alerts", x: 355, y: 190, layer: 4, w: 96 },
        ],
        edges: [
          { from: "reg", to: "sched", layer: 0 },
          { from: "sched", to: "fq", layer: 1, async: true },
          { from: "fq", to: "fetch", layer: 1, async: true },
          { from: "fetch", to: "raw", layer: 2 },
          { from: "raw", to: "parse", layer: 2, async: true },
          { from: "parse", to: "norm", layer: 3, async: true },
          { from: "norm", to: "db", layer: 3, label: "upsert" },
          { from: "fq", to: "dlq", layer: 4, async: true },
        ],
        layers: [
          { label: "Sources", note: "A registry stores each source's URL patterns, schedule, rate limit and parser version. The scheduler enqueues work from it.", stats: [{ label: "Sources", value: "500" }] },
          { label: "Fetch", note: "Fetchers honour per-domain concurrency and robots rules. Network failures retry with backoff.", stats: [{ label: "Politeness", value: "per-domain limits", tone: "good" }] },
          { label: "Snapshot + parse", note: "Raw HTML is saved before parsing, tagged with the parser version — re-run parsing after a fix without refetching.", stats: [{ label: "Replay", value: "from S3", tone: "good" }] },
          { label: "Normalize", note: "Titles, salaries, locations normalized; fingerprint dedupes the same job posted on multiple sites. Upserts are idempotent.", stats: [{ label: "Duplicates", value: "merged", tone: "good" }] },
          { label: "Failure handling", note: "Poison pages go to a DLQ; a source yielding 0 jobs twice in a row alerts the owner.", stats: [{ label: "Silent breakage", value: "detected", tone: "good" }] },
        ],
      }}
    />
  ),
  "jp-search": () => (
    <FlowDemo
      config={{
        title: "Search: “remote backend node”, posted < 7 days",
        actors: [
          { id: "user", label: "browser" },
          { id: "api", label: "search API" },
          { id: "cache", label: "Redis" },
          { id: "es", label: "search index" },
          { id: "db", label: "Postgres" },
        ],
        scenarioLabel: "Path",
        scenarios: [
          {
            id: "query",
            label: "Query",
            steps: [
              { from: "user", to: "api", label: "GET /search?q=…&cursor=…", note: "Cursor pagination, not OFFSET." },
              { from: "api", to: "cache", label: "GET search:{hash}", note: "Popular queries cached for 60s.", tone: "warn" },
              { from: "api", to: "es", label: "bool query + filters + facets", note: "Full-text relevance, posted_at filter, city facet counts." },
              { from: "es", to: "api", label: "20 hits + facets (40ms)", note: "Index holds denormalized job documents.", tone: "good" },
              { from: "api", to: "user", label: "200 {jobs, facets, nextCursor}", note: "~80ms end to end.", tone: "good" },
            ],
            outcome: { tone: "good", text: "Postgres is never touched by search traffic." },
            stats: [{ label: "Latency", value: "~80ms", tone: "good" }],
          },
          {
            id: "freshness",
            label: "Keeping it fresh",
            steps: [
              { from: "db", to: "db", label: "job upserted / expired", note: "Source of truth changes (new job, or it vanished from the source)." },
              { from: "db", to: "es", label: "outbox → index update", note: "Change events update the index within seconds.", tone: "good" },
              { from: "db", to: "es", label: "nightly reindex diff", note: "Reconciliation fixes any drift.", tone: "info" },
            ],
            outcome: { tone: "good", text: "index is eventually consistent with Postgres, with a safety net." },
            stats: [{ label: "Index lag", value: "seconds", tone: "good" }],
          },
        ],
      }}
    />
  ),
  "jp-progress": () => (
    <FlowDemo
      config={{
        title: "“Import my applications” · 300 items",
        actors: [
          { id: "ui", label: "browser" },
          { id: "api", label: "API" },
          { id: "q", label: "queue" },
          { id: "w", label: "worker" },
        ],
        scenarioLabel: "Run",
        scenarios: [
          {
            id: "sse",
            label: "SSE progress",
            steps: [
              { from: "ui", to: "api", label: "POST /imports", note: "Start the job." },
              { from: "api", to: "q", label: "enqueue import 51", note: "Row: status=queued, total=300, done=0." },
              { from: "api", to: "ui", label: "202 {importId: 51}", note: "Returns immediately.", tone: "good" },
              { from: "ui", to: "api", label: "GET /imports/51/events (SSE)", note: "One-way stream from server to browser." },
              { from: "w", to: "api", label: "progress 120/300, 3 retrying", note: "Worker updates the row every batch; API streams changes.", tone: "info" },
              { from: "api", to: "ui", label: "event: progress {done: 120}", note: "Progress bar moves.", tone: "good" },
              { from: "api", to: "ui", label: "event: completed {ok: 297, failed: 3}", note: "Partial failures reported, with a retry button.", tone: "good" },
            ],
            outcome: { tone: "good", text: "users see real progress; refreshing the page just reconnects the stream." },
            stats: [{ label: "Status source", value: "DB row", tone: "good" }, { label: "Resumable", value: "yes", tone: "good" }],
          },
          {
            id: "crash",
            label: "Worker restarts",
            steps: [
              { from: "w", to: "w", label: "crash at item 180", note: "Deploy or OOM mid-import.", tone: "bad" },
              { from: "q", to: "w", label: "redeliver import 51", note: "Job was never acked." },
              { from: "w", to: "api", label: "resume from checkpoint 180", note: "Progress is stored per batch; done items are skipped (idempotent).", tone: "good" },
              { from: "api", to: "ui", label: "event: progress {done: 180}", note: "The user sees a pause, not a restart from zero.", tone: "good" },
            ],
            outcome: { tone: "good", text: "checkpoints make long jobs survive restarts." },
            stats: [{ label: "Work redone", value: "≤ 1 batch", tone: "good" }],
          },
        ],
      }}
    />
  ),
};

export default function Week8Demo({ sectionId }: { sectionId: string }) {
  const render = week8Demos[sectionId];
  return render ? <div>{render()}</div> : null;
}
