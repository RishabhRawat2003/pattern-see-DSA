"use client";

import { useState } from "react";
import { DemoBtn, DemoShell } from "./DemoShell";
import {
  C,
  Caption,
  Packet,
  Segmented,
  Stage,
  Stat,
  Stats,
  SvgLine,
  SvgNode,
  useTicker,
} from "./kit";

type Mode = "cold" | "cached";
type NodeId = "browser" | "resolver" | "root" | "tld" | "auth";

const POS: Record<NodeId, [number, number]> = {
  browser: [56, 110],
  resolver: [176, 110],
  root: [330, 40],
  tld: [330, 110],
  auth: [330, 180],
};

type Step = { from: NodeId; to: NodeId; text: string; ms: number };

const STEPS: Record<Mode, Step[]> = {
  cold: [
    { from: "browser", to: "resolver", text: "Browser and OS caches miss — ask the recursive resolver for patternsee.dev.", ms: 8 },
    { from: "resolver", to: "root", text: "Resolver cache miss. Ask a root server: who handles .dev?", ms: 20 },
    { from: "root", to: "resolver", text: "Root replies with the .dev TLD nameservers (it does not know the IP).", ms: 20 },
    { from: "resolver", to: "tld", text: "Ask the .dev TLD server: who is authoritative for patternsee.dev?", ms: 25 },
    { from: "tld", to: "resolver", text: "TLD replies with the domain's authoritative nameservers.", ms: 25 },
    { from: "resolver", to: "auth", text: "Ask the authoritative nameserver for the A record.", ms: 30 },
    { from: "auth", to: "resolver", text: "Answer: A 76.76.21.21, TTL 300s. The resolver caches it for 5 minutes.", ms: 30 },
    { from: "resolver", to: "browser", text: "Resolver returns the IP. Next: TCP + TLS handshake, then the HTTP request.", ms: 8 },
  ],
  cached: [
    { from: "browser", to: "resolver", text: "Browser cache expired — ask the recursive resolver.", ms: 8 },
    { from: "resolver", to: "browser", text: "Resolver cache hit (TTL still valid). Answer returned without touching root, TLD or authoritative servers.", ms: 8 },
  ],
};

const RECORDS = [
  ["A", "patternsee.dev", "76.76.21.21"],
  ["AAAA", "patternsee.dev", "2606:4700::6810"],
  ["CNAME", "www.patternsee.dev", "patternsee.dev"],
  ["MX", "patternsee.dev", "10 mail.provider.com"],
  ["TXT", "patternsee.dev", '"v=spf1 include:…"'],
];

export function DnsDemo() {
  const [mode, setMode] = useState<Mode>("cold");
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const steps = STEPS[mode];
  const cur = step >= 0 ? steps[step] : undefined;
  const elapsed = steps.slice(0, step + 1).reduce((a, s) => a + s.ms, 0);
  const done = step === steps.length - 1;

  const advance = () => {
    setStep((s) => {
      if (s >= steps.length - 1) {
        setPlaying(false);
        return s;
      }
      return s + 1;
    });
  };
  useTicker(playing, 1100, advance);

  const reset = (m: Mode = mode) => {
    setMode(m);
    setStep(-1);
    setPlaying(false);
  };

  const edgeActive = (a: NodeId, b: NodeId) =>
    !!cur && ((cur.from === a && cur.to === b) || (cur.from === b && cur.to === a));

  return (
    <DemoShell
      title="DNS · from name to IP"
      controls={
        <>
          <DemoBtn
            primary={!playing}
            onClick={() => {
              if (done) setStep(-1);
              setPlaying((p) => !p);
            }}
          >
            {playing ? "Pause" : done ? "Replay" : "Play"}
          </DemoBtn>
          <DemoBtn onClick={advance}>Step</DemoBtn>
          <DemoBtn onClick={() => reset()}>Reset</DemoBtn>
        </>
      }
    >
      <Segmented
        label="Lookup"
        value={mode}
        onChange={(m) => reset(m)}
        options={[
          { value: "cold", label: "Cold (nothing cached)" },
          { value: "cached", label: "Within TTL" },
        ]}
      />

      <Stage className="mt-3">
        <svg viewBox="0 0 420 220" className="h-auto w-full" role="img" aria-label="DNS resolution path">
          <SvgLine from={POS.browser} to={POS.resolver} active={edgeActive("browser", "resolver")} />
          <SvgLine from={POS.resolver} to={POS.root} active={edgeActive("resolver", "root")} />
          <SvgLine from={POS.resolver} to={POS.tld} active={edgeActive("resolver", "tld")} />
          <SvgLine from={POS.resolver} to={POS.auth} active={edgeActive("resolver", "auth")} />

          <SvgNode {...xy("browser")} label="browser" sub="+ OS cache" tone={cur?.to === "browser" && done ? "good" : "neutral"} />
          <SvgNode {...xy("resolver")} w={96} label="resolver" sub={mode === "cached" ? "cache: hit" : step >= 6 ? "cached 300s" : "recursive"} tone={mode === "cached" && step >= 1 ? "good" : "info"} />
          <SvgNode {...xy("root")} label="root" sub="." dim={mode === "cached"} />
          <SvgNode {...xy("tld")} label="TLD" sub=".dev" dim={mode === "cached"} />
          <SvgNode {...xy("auth")} w={100} label="authoritative" sub="patternsee.dev" dim={mode === "cached"} />

          {cur ? (
            <Packet
              key={`${mode}-${step}`}
              from={POS[cur.from]}
              to={POS[cur.to]}
              color={cur.to === "browser" || cur.from === "auth" ? C.jade : C.saffron}
            />
          ) : null}
        </svg>
      </Stage>

      <Caption>
        {cur
          ? `${step + 1}/${steps.length} · ${cur.text}`
          : "Press Play or Step to follow the lookup."}
      </Caption>

      <Stats>
        <Stat label="Hops" value={`${Math.max(0, step + 1)}/${steps.length}`} />
        <Stat label="DNS time" value={`~${elapsed} ms`} tone={mode === "cached" ? "good" : "warn"} />
        <Stat label="Servers asked" value={mode === "cached" ? "1" : "4"} tone="info" />
      </Stats>

      <div className="viz-scroll mt-4">
        <table className="w-full min-w-[22rem] text-left font-mono text-[12px]">
          <caption className="sr-only">Common DNS record types</caption>
          <thead>
            <tr className="text-muted">
              <th className="py-1.5 pr-3 font-normal">Type</th>
              <th className="py-1.5 pr-3 font-normal">Name</th>
              <th className="py-1.5 font-normal">Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {RECORDS.map(([t, n, v]) => (
              <tr key={t}>
                <td className="py-1.5 pr-3 text-saffron">{t}</td>
                <td className="py-1.5 pr-3 text-paper/80">{n}</td>
                <td className="py-1.5 text-paper/80">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DemoShell>
  );
}

function xy(id: NodeId) {
  return { x: POS[id][0], y: POS[id][1] };
}
