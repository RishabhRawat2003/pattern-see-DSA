"use client";

import { useState } from "react";
import { DemoShell } from "./DemoShell";
import {
  C,
  Caption,
  Code,
  MONO,
  Packet,
  Segmented,
  Stage,
  SvgLine,
  SvgNode,
} from "./kit";

type Adapter = "none" | "redis";
type Client = "A" | "B" | "C" | "D";

const SERVER: Record<Client, 1 | 2> = { A: 1, B: 1, C: 2, D: 2 };
const CPOS: Record<Client, [number, number]> = {
  A: [52, 50],
  B: [52, 150],
  C: [368, 50],
  D: [368, 150],
};
const S1: [number, number] = [150, 100];
const S2: [number, number] = [270, 100];
const REDIS: [number, number] = [210, 186];
const NAMES: Record<Client, string> = { A: "recruiter", B: "hiring mgr", C: "candidate", D: "interviewer" };

export function WebSocketDemo() {
  const [adapter, setAdapter] = useState<Adapter>("none");
  const [sender, setSender] = useState<Client | null>(null);
  const [n, setN] = useState(0);

  const srv = sender ? SERVER[sender] : null;
  const recipients = (Object.keys(SERVER) as Client[]).filter(
    (c) => c !== sender && (adapter === "redis" || SERVER[c] === srv),
  );
  const missed = sender
    ? (Object.keys(SERVER) as Client[]).filter((c) => c !== sender && !recipients.includes(c))
    : [];
  const sPos = (s: 1 | 2) => (s === 1 ? S1 : S2);

  const send = (c: Client) => {
    setSender(c);
    setN((x) => x + 1);
  };

  return (
    <DemoShell title="WebSockets · one room, two servers">
      <Segmented
        label="Socket.IO adapter"
        value={adapter}
        onChange={(a) => {
          setAdapter(a);
          setSender(null);
        }}
        options={[
          { value: "none", label: "In-memory (default)" },
          { value: "redis", label: "Redis adapter" },
        ]}
      />

      <Stage className="mt-3" glow="jade">
        <svg viewBox="0 0 420 210" className="h-auto w-full" role="img" aria-label="Clients connected to two servers">
          {(Object.keys(CPOS) as Client[]).map((c) => (
            <SvgLine key={c} from={CPOS[c]} to={sPos(SERVER[c])} active={c === sender || recipients.includes(c) && !!sender} color={C.jade} />
          ))}
          {adapter === "redis" ? (
            <>
              <SvgLine from={S1} to={REDIS} active={!!sender} color={C.rose} dashed />
              <SvgLine from={S2} to={REDIS} active={!!sender} color={C.rose} dashed />
              <SvgNode x={REDIS[0]} y={REDIS[1]} w={96} h={30} label="Redis pub/sub" tone="bad" />
            </>
          ) : null}

          <SvgNode x={S1[0]} y={S1[1]} w={80} label="server 1" sub="room job-42" tone="info" />
          <SvgNode x={S2[0]} y={S2[1]} w={80} label="server 2" sub="room job-42" tone="info" />

          {(Object.keys(CPOS) as Client[]).map((c) => (
            <SvgNode
              key={c}
              x={CPOS[c][0]}
              y={CPOS[c][1]}
              w={88}
              label={NAMES[c]}
              sub={c === sender ? "sent" : recipients.includes(c) && sender ? "received" : missed.includes(c) ? "missed" : `on server ${SERVER[c]}`}
              tone={c === sender ? "warn" : recipients.includes(c) && sender ? "good" : missed.includes(c) ? "bad" : "neutral"}
            />
          ))}

          {sender && srv ? (
            <g key={n}>
              <Packet from={CPOS[sender]} to={sPos(srv)} duration={0.45} />
              {adapter === "redis" ? (
                <>
                  <Packet from={sPos(srv)} to={REDIS} color={C.rose} duration={0.35} delay={0.45} />
                  <Packet from={REDIS} to={sPos(srv === 1 ? 2 : 1)} color={C.rose} duration={0.35} delay={0.8} />
                </>
              ) : null}
              {recipients.map((c) => (
                <Packet
                  key={c}
                  from={sPos(SERVER[c])}
                  to={CPOS[c]}
                  color={C.jade}
                  duration={0.45}
                  delay={SERVER[c] === srv ? 0.5 : 1.15}
                />
              ))}
            </g>
          ) : null}
          <text x={210} y={22} textAnchor="middle" fill={C.muted} fontSize={10} fontFamily={MONO}>
            load balancer spreads sockets across servers
          </text>
        </svg>
      </Stage>

      <div role="group" aria-label="Send a message as" className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-muted">Send as</span>
        {(Object.keys(SERVER) as Client[]).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => send(c)}
            className="min-h-9 cursor-pointer rounded-lg border border-[var(--line)] px-3 text-xs text-paper/85 transition-colors hover:border-saffron/50 hover:text-paper"
          >
            {NAMES[c]}
          </button>
        ))}
      </div>

      <Caption tone={missed.length ? "bad" : sender ? "good" : undefined}>
        {!sender
          ? "Pick a sender. Each server only knows about the sockets connected to it."
          : missed.length
            ? `${missed.map((c) => NAMES[c]).join(" and ")} never got the message: they are connected to the other server, and nothing tells it to broadcast.`
            : "Server publishes to Redis; every server subscribed to room job-42 forwards it to its own sockets. All three received it."}
      </Caption>

      <Code className="mt-3">
        {"GET /socket.io/?EIO=4&transport=websocket\nUpgrade: websocket\nConnection: Upgrade\n\n← 101 Switching Protocols   (now full-duplex)"}
      </Code>
    </DemoShell>
  );
}
