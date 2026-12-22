import type { SdDay } from "../types";

export const week2Day3: SdDay = {
  slug: "w2-d3-proxies-load-balancing",
  week: 2,
  day: 3,
  title: "Proxies, load balancing and gateways",
  summary:
    "Understand how requests enter a system and reach the right service or instance.",
  ready: true,
  outcome:
    "Explain what a reverse proxy, load balancer and API gateway each do, pick a balancing algorithm, and describe rolling, blue-green and canary deployments.",
  sections: [
    {
      id: "reverse-proxy",
      title: "Reverse proxy",
      lead: "A reverse proxy accepts client requests and forwards them to backend servers, hiding them from the internet.",
      bullets: [
        "TLS termination, compression, response buffering and path-based routing in one place.",
        "Nginx in front of Node.js: Node handles app logic, Nginx handles slow clients and static files.",
        "The app sees the proxy's IP — read the client IP from X-Forwarded-For, but only trust it from your own proxy.",
      ],
      example:
        "Nginx terminates HTTPS on :443, gzips JSON, and proxies /api to Node on 127.0.0.1:3000 with X-Forwarded-For and X-Forwarded-Proto set.",
    },
    {
      id: "load-balancing",
      title: "Load balancing",
      lead: "A load balancer distributes requests across multiple healthy targets.",
      bullets: [
        "Layer 4 balances TCP connections; Layer 7 understands HTTP and can route by path, header or host.",
        "Round robin is simple; least connections adapts to slow requests; weighted routing suits uneven hardware; consistent hashing keeps keys on the same node.",
        "Health checks remove failing targets; draining lets in-flight requests finish before removal.",
        "Sticky sessions hide a stateful design and unbalance load — keep state in a shared store instead.",
        "AWS ALB routes to target groups that hold your instances or containers.",
      ],
      example:
        "One instance is slow because of a noisy neighbour. Round robin keeps sending it a third of traffic; least connections notices its queue and sends it less.",
    },
    {
      id: "api-gateway",
      title: "API gateway",
      lead: "An API gateway is an entry point for API traffic that centralizes cross-cutting policies.",
      bullets: [
        "Authentication, authorization, throttling, routing, request transformation and analytics.",
        "Reverse proxy = forward traffic; load balancer = spread traffic; gateway = enforce API policy. Products often do all three.",
        "The gateway can become a bottleneck or a single operational dependency — make it redundant.",
        "Internal service-to-service calls should not automatically go through the public gateway.",
      ],
      example:
        "The gateway rejects a missing token with 401 and an over-limit client with 429 before any request reaches the jobs service.",
    },
    {
      id: "deploy-routing",
      title: "DNS and deployment routing",
      lead: "Domain → DNS → load balancer → target group → application instance. Deployments change what sits at the end of that chain.",
      bullets: [
        "Health checks gate which instances receive traffic during a rollout.",
        "Rolling: replace instances a few at a time — no extra capacity, but two versions run together.",
        "Blue-green: run a full new environment, switch all traffic at once, switch back instantly if needed.",
        "Canary: send a small slice of traffic to the new version and watch error rate before widening.",
        "Nginx, ALB and API Gateway each sit at a different point in this chain.",
      ],
      example:
        "Ship v2 to 5% of traffic. Error rate goes from 0.2% to 3% within ten minutes, so roll back — 95% of users never saw the bug.",
    },
  ],
  checkpoints: [
    "Draw the path from domain name to application instance and label each hop.",
    "Explain the difference between L4 and L7 load balancing.",
    "Say when you would choose least connections over round robin.",
    "Compare rolling, blue-green and canary deployments by cost and rollback speed.",
  ],
  interviewQs: [
    "What is the difference between a reverse proxy, a load balancer and an API gateway?",
    "Why are sticky sessions usually a smell, and what would you do instead?",
    "How would you release a risky change to a high-traffic API?",
  ],
};
