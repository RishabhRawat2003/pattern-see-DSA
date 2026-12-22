import type { SdDay } from "../types";

export const week2Day1: SdDay = {
  slug: "w2-d1-internet-transport",
  week: 2,
  day: 1,
  title: "Internet and transport fundamentals",
  summary:
    "Follow a request from a client to a backend and understand the protocols involved.",
  ready: true,
  outcome:
    "Trace a request from a domain name to a server response, explain what DNS, HTTP, TLS and TCP each contribute, and choose between TCP and UDP for a workload.",
  sections: [
    {
      id: "dns-resolution",
      title: "DNS",
      lead: "DNS translates a domain name into an IP address so clients can locate a server. Most lookups never reach the authoritative nameserver because answers are cached along the way.",
      bullets: [
        "A recursive resolver walks root → TLD → authoritative nameserver on your behalf, then caches the answer.",
        "Records: A (IPv4), AAAA (IPv6), CNAME (alias to another name), MX (mail), TXT (verification, SPF).",
        "TTL controls how long caches keep an answer — there is no global “propagation”, only caches expiring.",
        "Typing a domain in a browser: browser cache → OS cache → resolver → TCP/TLS connect → HTTP request.",
      ],
      example:
        "Before a migration, lower the record's TTL from 3600s to 60s a day ahead. When you switch the IP, clients pick up the change within about a minute instead of an hour.",
    },
    {
      id: "http-https",
      title: "HTTP and HTTPS",
      lead: "HTTP defines request/response semantics; HTTPS protects HTTP traffic using TLS. Method semantics tell clients and proxies what is safe to retry or cache.",
      bullets: [
        "Safe methods (GET, HEAD) do not change state; idempotent methods (GET, PUT, DELETE) can be repeated with the same result. POST and PATCH are neither by default.",
        "Status families: 2xx success, 3xx redirect, 4xx client error, 5xx server error.",
        "Headers carry content type, cookies, auth and caching rules (Cache-Control, ETag).",
        "TLS adds a handshake, certificate validation and encryption in transit; TLS 1.3 needs one extra round trip.",
        "HTTP/2 multiplexes streams over one connection; HTTP/3 runs over QUIC (UDP) to avoid TCP head-of-line blocking.",
      ],
      example:
        "A client retries a PUT /users/42 after a timeout safely, because PUT replaces the resource with the same body. Retrying POST /orders could create a second order.",
    },
    {
      id: "tcp-udp",
      title: "TCP vs UDP",
      lead: "TCP provides a reliable, ordered byte stream; UDP sends independent datagrams without built-in delivery guarantees.",
      bullets: [
        "TCP: three-way handshake, acknowledgements, retransmission, ordering and congestion control.",
        "UDP: no handshake, low overhead — the application decides whether lost data matters.",
        "HTTP runs over TCP (or QUIC on UDP); DNS, voice/video and real-time games commonly use UDP.",
        "UDP is not automatically faster: if you need reliability you end up rebuilding parts of TCP yourself.",
      ],
      example:
        "In a video call a lost frame is better skipped than delivered late, so UDP fits. A file download needs every byte in order, so TCP fits.",
    },
  ],
  checkpoints: [
    "List every step between typing a URL and receiving the first byte of HTML.",
    "Explain what TTL means for a DNS change and why “propagation” is a misleading word.",
    "Classify GET, POST, PUT, PATCH and DELETE as safe and/or idempotent.",
    "Give one workload that suits TCP and one that suits UDP, with the reason.",
  ],
  interviewQs: [
    "What happens when you type a URL into the browser and press enter?",
    "Why is it safe for a client library to retry a PUT but not a POST?",
    "Your team wants to switch an internal API to UDP “because it is faster”. How do you respond?",
  ],
};
