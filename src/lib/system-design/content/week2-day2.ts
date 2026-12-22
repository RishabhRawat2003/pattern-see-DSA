import type { SdDay } from "../types";

export const week2Day2: SdDay = {
  slug: "w2-d2-api-communication",
  week: 2,
  day: 2,
  title: "API communication patterns",
  summary:
    "Choose a communication style based on whether the client needs one response, repeated updates or continuous two-way communication.",
  ready: true,
  outcome:
    "Design clean REST endpoints, and choose between polling, long polling, SSE and WebSockets based on update frequency, direction and infrastructure cost.",
  sections: [
    {
      id: "rest-api",
      title: "REST APIs",
      lead: "REST-style APIs model resources, use HTTP methods for actions, and keep each request/response self-contained.",
      bullets: [
        "Resource-oriented URLs (/jobs, /jobs/42/applications) with nouns, not verbs.",
        "Use the right status code: 201 for created, 204 for no content, 404 for missing, 409 for conflicts, 422 for validation.",
        "Filtering, sorting and pagination via query params; one consistent error format everywhere.",
        "Authentication (who are you) and authorization (what may you do) are separate checks.",
        "REST is the default for CRUD and client-initiated requests.",
      ],
      example:
        "POST /jobs returns 201 with a Location header; GET /jobs?status=open&sort=-createdAt&limit=20 lists; a bad payload returns 422 with { error: { code, message, fields } }.",
    },
    {
      id: "polling",
      title: "Polling and long polling",
      lead: "Polling asks the server repeatedly for updates; long polling holds a request open until an update arrives or a timeout passes.",
      bullets: [
        "Short polling: simple, but a short interval wastes requests and a long interval delays updates.",
        "Long polling: the server responds as soon as there is data, then the client immediately reconnects.",
        "Each held request occupies a connection and memory on the server — watch connection limits and timeouts.",
        "Good when push infrastructure is unavailable or updates are infrequent.",
      ],
      example:
        "Checking an export job every 5s works fine for a few users. With 50k users it is 10k requests/second, almost all returning “not ready”.",
    },
    {
      id: "sse",
      title: "Server-Sent Events (SSE)",
      lead: "SSE keeps a one-way HTTP stream open so the server can push text events to the browser.",
      bullets: [
        "Browsers use EventSource; communication is server → client only.",
        "Event IDs let the browser reconnect with Last-Event-ID and resume without losing events.",
        "Send heartbeats so proxies and load balancers do not close idle streams; disable proxy buffering.",
        "Good fits: job progress, live status, notifications and dashboards.",
        "Not a WebSocket replacement — the client still sends data with normal HTTP requests.",
      ],
      example:
        "A resume-parsing job streams progress events 10%, 40%, 80%, done. If Wi-Fi drops at 40%, the browser reconnects with Last-Event-ID: 2 and the server resumes from event 3.",
    },
    {
      id: "websockets",
      title: "WebSockets and Socket.IO",
      lead: "WebSockets provide a persistent, bidirectional connection; Socket.IO adds rooms, acknowledgements, reconnection and fallbacks.",
      bullets: [
        "Starts as an HTTP request with Upgrade: websocket, then becomes a full-duplex connection.",
        "Socket.IO rooms and namespaces group connections; acknowledgements confirm delivery.",
        "Scaling out needs a shared adapter (e.g. Redis) so a message reaches users connected to other instances.",
        "Handle auth at connect time, heartbeats, reconnection and backpressure for slow clients.",
        "Choose WebSockets for chat, collaboration and interactive real-time features.",
      ],
      example:
        "Recruiter A is connected to server 1 and candidate B to server 2. Without a Redis adapter, A's message only reaches sockets on server 1 — B never sees it.",
    },
  ],
  checkpoints: [
    "Design REST endpoints for jobs and applications, including status codes for create, missing and validation errors.",
    "Compare short polling and long polling in request count and update delay.",
    "Explain how SSE resumes after a dropped connection.",
    "Explain why WebSockets need a shared adapter when you run more than one server.",
  ],
  interviewQs: [
    "You need to show live progress for a long-running export. Which pattern do you pick and why?",
    "How would you scale a chat service built on WebSockets across many servers?",
    "When is plain polling the right answer?",
  ],
};
