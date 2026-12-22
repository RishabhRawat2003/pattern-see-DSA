"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useMemo, useState } from "react";
import { DemoBtn, DemoShell } from "./DemoShell";
import { Caption, Segmented, Stat, Stats, prand } from "./kit";

type Loss = "0" | "15" | "35";
const N = 10;
const GAP = 30;
const LATENCY = 60;
const RTO = 240;

export function TcpUdpDemo() {
  const reduce = useReducedMotion();
  const [loss, setLoss] = useState<Loss>("15");
  const [seed, setSeed] = useState(3);

  const sim = useMemo(() => {
    const p = Number(loss) / 100;
    const lost = Array.from({ length: N }, (_, i) => prand(seed * 31 + i) < p);
    const arrive = lost.map((l, i) => i * GAP + LATENCY + (l ? RTO : 0));
    // TCP delivers in order: packet i reaches the app once every earlier packet has.
    const tcpDeliver = arrive.map((_, i) => Math.max(...arrive.slice(0, i + 1)));
    const udpDeliver = lost.map((l, i) => (l ? null : i * GAP + LATENCY));
    return {
      lost,
      tcpDeliver,
      udpDeliver,
      tcpDone: Math.max(...tcpDeliver),
      udpDone: Math.max(...udpDeliver.map((d) => d ?? 0)),
      udpGot: udpDeliver.filter((d) => d !== null).length,
      blocked: tcpDeliver.filter((d, i) => d > i * GAP + LATENCY && !lost[i]).length,
    };
  }, [loss, seed]);

  const maxT = Math.max(sim.tcpDone, 400);
  const lostCount = sim.lost.filter(Boolean).length;

  return (
    <DemoShell
      title="TCP vs UDP · same packets, lossy network"
      controls={<DemoBtn primary onClick={() => setSeed((s) => s + 1)}>Send again</DemoBtn>}
    >
      <Segmented
        label="Packet loss"
        value={loss}
        onChange={setLoss}
        options={[
          { value: "0", label: "0%" },
          { value: "15", label: "15%" },
          { value: "35", label: "35%" },
        ]}
      />

      <div className="mt-4 space-y-4">
        {(["tcp", "udp"] as const).map((proto) => (
          <div key={`${proto}-${seed}-${loss}`}>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <p className="font-mono text-xs text-paper">
                {proto === "tcp" ? "TCP · reliable, ordered stream" : "UDP · independent datagrams"}
              </p>
              <p className="font-mono text-[11px] text-muted">time when the app receives each packet →</p>
            </div>
            <div className="relative h-14 rounded-lg border border-[var(--line)] bg-paper/[0.02]">
              {Array.from({ length: N }, (_, i) => {
                const t = proto === "tcp" ? sim.tcpDeliver[i] : sim.udpDeliver[i];
                const lost = sim.lost[i];
                const retrans = proto === "tcp" && lost;
                const waited = proto === "tcp" && !lost && t !== i * GAP + LATENCY;
                const left = ((t ?? i * GAP + LATENCY) / maxT) * 92 + 2;
                const row = i % 2 === 0 ? "top-2" : "top-7";
                const cls = t === null
                  ? "border-dashed border-rose-300/60 text-rose-300/80"
                  : retrans
                    ? "border-saffron bg-saffron/20 text-saffron"
                    : waited
                      ? "border-sky/60 bg-sky/10 text-sky"
                      : "border-jade/60 bg-jade/15 text-jade";
                return (
                  <motion.span
                    key={i}
                    className={`absolute ${row} grid h-5 w-6 place-items-center rounded border font-mono text-[10px] ${cls}`}
                    style={{ left: `${left}%` }}
                    initial={reduce ? false : { opacity: 0, x: -24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: reduce ? 0 : ((t ?? i * GAP) / maxT) * 1.4 }}
                    title={
                      t === null
                        ? `Packet ${i + 1} lost`
                        : `Packet ${i + 1} at ${t}ms${retrans ? " (retransmitted)" : waited ? " (waited for an earlier packet)" : ""}`
                    }
                  >
                    {t === null ? "×" : i + 1}
                  </motion.span>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted" aria-label="Legend">
        <li><span className="text-jade">■</span> on time</li>
        <li><span className="text-saffron">■</span> retransmitted</li>
        <li><span className="text-sky">■</span> waited for an earlier packet</li>
        <li><span className="text-rose-300">×</span> lost, never delivered</li>
      </ul>

      <Stats>
        <Stat label="TCP delivered" value={`${N}/${N} · ${sim.tcpDone}ms`} tone={lostCount ? "warn" : "good"} hint="complete, in order" />
        <Stat label="UDP delivered" value={`${sim.udpGot}/${N} · ${sim.udpDone}ms`} tone={sim.udpGot < N ? "bad" : "good"} hint="whatever arrived" />
        <Stat label="Head-of-line waits" value={sim.blocked} tone={sim.blocked ? "info" : "good"} hint="TCP packets held back" />
      </Stats>

      <Caption>
        {lostCount === 0
          ? "No loss: both arrive at the same time. UDP only saved the handshake."
          : `${lostCount} packet${lostCount > 1 ? "s" : ""} lost. TCP retransmits and holds later packets until the gap is filled — complete but late. UDP delivers on time with holes, which is fine for a video frame and terrible for a file.`}
      </Caption>
    </DemoShell>
  );
}
