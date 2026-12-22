"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoBtn, DemoShell } from "./DemoShell";
import { Caption, Chip, Segmented, useTicker } from "./kit";

const EVENTS = [
  { id: 1, pct: 10, msg: "uploaded" },
  { id: 2, pct: 25, msg: "extracting text" },
  { id: 3, pct: 45, msg: "parsing sections" },
  { id: 4, pct: 60, msg: "matching skills" },
  { id: 5, pct: 80, msg: "scoring" },
  { id: 6, pct: 100, msg: "done" },
];

type Entry = { kind: "event" | "replay" | "info" | "heartbeat"; text: string; key: number };
type S = {
  produced: number;
  connected: boolean;
  reconnectIn: number;
  lastId: number;
  log: Entry[];
  missed: number;
};

const INITIAL: S = { produced: 0, connected: true, reconnectIn: 0, lastId: 0, log: [], missed: 0 };
let k = 0;

export function SseDemo() {
  const reduce = useReducedMotion();
  const [s, setS] = useState<S>(INITIAL);
  const [playing, setPlaying] = useState(false);
  const [resume, setResume] = useState<"on" | "off">("on");

  const finished = s.produced >= EVENTS.length && s.connected;

  const tick = () =>
    setS((p) => {
      if (p.produced >= EVENTS.length && p.connected) return p;
      const n = { ...p, log: [...p.log] };
      if (!n.connected) {
        n.reconnectIn -= 1;
        if (n.reconnectIn <= 0) {
          n.connected = true;
          if (resume === "on") {
            n.log.push({ kind: "info", text: `reconnect · Last-Event-ID: ${n.lastId}`, key: ++k });
            EVENTS.slice(n.lastId, n.produced).forEach((e) => {
              n.log.push({ kind: "replay", text: `id: ${e.id} · ${e.pct}% ${e.msg}`, key: ++k });
              n.lastId = e.id;
            });
          } else {
            n.log.push({ kind: "info", text: "reconnect · no Last-Event-ID", key: ++k });
            n.missed += n.produced - n.lastId;
            n.lastId = n.produced;
          }
          return n;
        }
      }
      if (n.produced < EVENTS.length) {
        const e = EVENTS[n.produced];
        n.produced += 1;
        if (n.connected) {
          n.log.push({ kind: "event", text: `id: ${e.id} · ${e.pct}% ${e.msg}`, key: ++k });
          n.lastId = e.id;
        }
      } else if (n.connected) {
        n.log.push({ kind: "heartbeat", text: ": heartbeat", key: ++k });
      }
      return n;
    });

  useTicker(playing && !finished, 1000, tick);

  const drop = () =>
    setS((p) =>
      p.connected
        ? {
            ...p,
            connected: false,
            reconnectIn: 2,
            log: [...p.log, { kind: "info", text: "connection dropped (Wi-Fi blip)", key: ++k }],
          }
        : p,
    );

  const shownPct = s.lastId ? EVENTS[s.lastId - 1].pct : 0;

  return (
    <DemoShell
      title="SSE · resume-parsing job progress"
      controls={
        <>
          <DemoBtn
            primary={!playing}
            onClick={() => {
              if (finished) setS(INITIAL);
              setPlaying((v) => !v || finished);
            }}
          >
            {finished ? "Replay" : playing ? "Pause" : "Play"}
          </DemoBtn>
          <DemoBtn onClick={drop}>Drop connection</DemoBtn>
          <DemoBtn
            onClick={() => {
              setS(INITIAL);
              setPlaying(false);
            }}
          >
            Reset
          </DemoBtn>
        </>
      }
    >
      <Segmented
        label="On reconnect"
        value={resume}
        onChange={(v) => {
          setResume(v);
          setS(INITIAL);
          setPlaying(false);
        }}
        options={[
          { value: "on", label: "Send Last-Event-ID" },
          { value: "off", label: "Start fresh" },
        ]}
      />

      <div className="mt-4 flex items-center gap-3">
        <Chip tone={s.connected ? "good" : "bad"}>
          {s.connected ? "EventSource open" : `reconnecting in ${s.reconnectIn}s`}
        </Chip>
        <span className="font-mono text-xs text-muted">server sent {s.produced}/{EVENTS.length}</span>
      </div>

      <div className="mt-3">
        <div
          className="h-3 overflow-hidden rounded-full bg-paper/10"
          role="progressbar"
          aria-label="Job progress shown in the browser"
          aria-valuenow={shownPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-sky to-jade"
            initial={false}
            animate={{ width: `${shownPct}%` }}
            transition={{ duration: reduce ? 0 : 0.4 }}
          />
        </div>
        <p className="mt-1.5 font-mono text-xs text-paper/80">browser shows {shownPct}%</p>
      </div>

      <ol
        className="viz-scroll mt-4 h-44 space-y-1 overflow-y-auto rounded-lg border border-[var(--line)] bg-black/25 p-2.5 font-mono text-[12px]"
        aria-label="Event stream log"
      >
        {s.log.length === 0 ? (
          <li className="text-muted">Press Play, then Drop connection while the job is running.</li>
        ) : null}
        <AnimatePresence initial={false}>
          {s.log.map((e) => (
            <motion.li
              key={e.key}
              initial={reduce ? false : { opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              className={
                e.kind === "event"
                  ? "text-jade"
                  : e.kind === "replay"
                    ? "text-saffron"
                    : e.kind === "heartbeat"
                      ? "text-muted/70"
                      : "text-sky"
              }
            >
              {e.kind === "replay" ? "↺ " : e.kind === "info" ? "· " : ""}
              {e.text}
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>

      <Caption tone={s.missed ? "bad" : undefined}>
        {s.missed
          ? `${s.missed} event${s.missed > 1 ? "s" : ""} lost while disconnected — without Last-Event-ID the server cannot know where you left off.`
          : resume === "on"
            ? "Each event has an id. After a drop the browser reconnects with Last-Event-ID and the server replays what was missed (orange)."
            : "Drop the connection mid-job to see what happens without Last-Event-ID."}
      </Caption>
    </DemoShell>
  );
}
