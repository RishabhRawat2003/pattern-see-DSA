"use client";

import { useState } from "react";
import { DemoShell } from "./DemoShell";
import { C, Caption, Code, Packet, Stage, Stat, Stats, SvgLine, SvgNode } from "./kit";

type Opt = "tls" | "gzip" | "xff";
const OPTS: { id: Opt; label: string }[] = [
  { id: "tls", label: "Terminate TLS" },
  { id: "gzip", label: "gzip responses" },
  { id: "xff", label: "Forward client IP" },
];

export function ReverseProxyDemo() {
  const [on, setOn] = useState<Record<Opt, boolean>>({ tls: true, gzip: false, xff: false });
  const [n, setN] = useState(0);
  const toggle = (o: Opt) => {
    setOn((p) => ({ ...p, [o]: !p[o] }));
    setN((x) => x + 1);
  };

  const conf = [
    "server {",
    on.tls ? "  listen 443 ssl;\n  ssl_certificate     /etc/ssl/api.crt;\n  ssl_certificate_key /etc/ssl/api.key;" : "  listen 80;",
    on.gzip ? "  gzip on;\n  gzip_types application/json;" : null,
    "  location /api/ {",
    "    proxy_pass http://127.0.0.1:3000;",
    on.xff ? "    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;\n    proxy_set_header X-Forwarded-Proto $scheme;" : null,
    "  }",
    "}",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <DemoShell title="Reverse proxy · Nginx in front of Node">
      <div role="group" aria-label="Proxy features" className="flex flex-wrap gap-1.5">
        {OPTS.map((o) => (
          <button
            key={o.id}
            type="button"
            role="switch"
            aria-checked={on[o.id]}
            onClick={() => toggle(o.id)}
            className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs transition-colors ${
              on[o.id] ? "border-jade/50 bg-jade/10 text-jade" : "border-[var(--line)] text-muted hover:text-paper"
            }`}
          >
            <span aria-hidden className={`h-2 w-2 rounded-full ${on[o.id] ? "bg-jade" : "bg-paper/25"}`} />
            {o.label}
          </button>
        ))}
      </div>

      <Stage className="mt-3">
        <svg viewBox="0 0 420 120" className="h-auto w-full" role="img" aria-label="Client to Nginx to Node">
          <SvgLine from={[60, 60]} to={[210, 60]} active color={on.tls ? C.jade : C.rose} />
          <SvgLine from={[210, 60]} to={[360, 60]} active color={C.sky} />
          <SvgNode x={60} y={60} w={92} label="client" sub="203.0.113.7" />
          <SvgNode x={210} y={60} w={96} label="nginx" sub={on.tls ? ":443 public" : ":80 public"} tone="warn" />
          <SvgNode x={360} y={60} w={92} label="node" sub="127.0.0.1:3000" tone="info" />
          <text x={135} y={44} textAnchor="middle" fill={on.tls ? C.jade : C.rose} fontSize={10} fontFamily="ui-monospace,monospace">
            {on.tls ? "HTTPS (encrypted)" : "HTTP (plaintext)"}
          </text>
          <text x={285} y={44} textAnchor="middle" fill={C.sky} fontSize={10} fontFamily="ui-monospace,monospace">
            private network
          </text>
          <g key={n}>
            <Packet from={[60, 60]} to={[210, 60]} duration={0.5} color={on.tls ? C.jade : C.rose} />
            <Packet from={[210, 60]} to={[360, 60]} duration={0.5} delay={0.5} color={C.sky} />
          </g>
        </svg>
      </Stage>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="min-w-0">
          <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-muted">nginx.conf</p>
          <Code>{conf}</Code>
        </div>
        <div className="min-w-0">
          <p className="mb-1.5 font-mono text-[11px] uppercase tracking-wider text-muted">What Node sees</p>
          <Code>
            {`req.socket.remoteAddress  127.0.0.1\nreq.ip (trust proxy = 1)  ${on.xff ? "203.0.113.7" : "127.0.0.1"}\nreq.protocol              ${on.xff && on.tls ? "https" : "http"}\nX-Forwarded-For           ${on.xff ? "203.0.113.7" : "(not set)"}`}
          </Code>
        </div>
      </div>

      <Stats>
        <Stat label="Response size" value={on.gzip ? "9 KB" : "48 KB"} tone={on.gzip ? "good" : "warn"} hint="JSON job list" />
        <Stat label="Certs live in" value={on.tls ? "nginx only" : "nowhere"} tone={on.tls ? "good" : "bad"} />
        <Stat label="Rate limit by IP" value={on.xff ? "per client" : "everyone = 127.0.0.1"} tone={on.xff ? "good" : "bad"} />
      </Stats>

      <Caption>
        {!on.xff
          ? "Without forwarded headers every request appears to come from the proxy, so per-IP rate limits and audit logs are useless."
          : "Node trusts X-Forwarded-For only from its own proxy (trust proxy = 1). Never trust it directly from the internet — clients can forge it."}
      </Caption>
    </DemoShell>
  );
}
