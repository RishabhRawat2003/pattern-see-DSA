"use client";

import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoBtn, DemoShell } from "./DemoShell";
import { Caption, Chip, Segmented, Stat, Stats, useTicker } from "./kit";

type Mode = "nokey" | "key";
type Step = { actor: "client" | "server" | "network"; text: string; charge?: boolean; key?: "processing" | "completed" };

const STEPS: Record<Mode, Step[]> = {
  nokey: [
    { actor: "client", text: "POST /payments  { amount: 500 }" },
    { actor: "server", text: "Charge card ₹500", charge: true },
    { actor: "network", text: "201 response lost — client times out after 5s" },
    { actor: "client", text: "Retry: POST /payments  { amount: 500 }" },
    { actor: "server", text: "Looks like a new payment. Charge card ₹500 again", charge: true },
    { actor: "server", text: "201 Created (second payment)" },
  ],
  key: [
    { actor: "client", text: "POST /payments  Idempotency-Key: pay_7f3a  { amount: 500 }" },
    { actor: "server", text: "INSERT key pay_7f3a (status=processing, body hash)", key: "processing" },
    { actor: "server", text: "Charge card ₹500", charge: true },
    { actor: "server", text: "Save response 201 → key status=completed", key: "completed" },
    { actor: "network", text: "201 response lost — client times out after 5s" },
    { actor: "client", text: "Retry with the same Idempotency-Key: pay_7f3a" },
    { actor: "server", text: "Key found, completed, same body hash → replay stored 201. No charge." },
  ],
};

export function IdempotencyDemo() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("key");
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const steps = STEPS[mode];
  const done = step >= steps.length - 1;
  const seen = steps.slice(0, step + 1);
  const charges = seen.filter((s) => s.charge).length;
  const keyState = [...seen].reverse().find((s) => s.key)?.key;

  const advance = () =>
    setStep((s) => {
      if (s >= steps.length - 1) {
        setPlaying(false);
        return s;
      }
      return s + 1;
    });
  useTicker(playing, reduce ? 400 : 1000, advance);

  const reset = (m: Mode = mode) => {
    setMode(m);
    setStep(-1);
    setPlaying(false);
  };

  return (
    <DemoShell
      title="Idempotency · the lost payment response"
      controls={
        <>
          <DemoBtn
            primary={!playing}
            onClick={() => {
              if (done) setStep(-1);
              setPlaying((p) => !p || done);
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
        label="Client sends"
        value={mode}
        onChange={(m) => reset(m)}
        options={[
          { value: "nokey", label: "No key" },
          { value: "key", label: "Idempotency-Key" },
        ]}
      />

      <ol className="mt-4 space-y-1.5" aria-label="Request timeline">
        {steps.map((s, i) => {
          const visible = i <= step;
          const tone =
            s.actor === "network" ? "border-rose-300/40 text-rose-300" : s.charge ? "border-saffron/50 text-saffron" : s.actor === "client" ? "border-sky/40 text-sky" : "border-jade/40 text-jade";
          return (
            <motion.li
              key={`${mode}-${i}`}
              animate={{ opacity: visible ? 1 : 0.25 }}
              transition={{ duration: reduce ? 0 : 0.25 }}
              className={`flex gap-3 rounded-lg border bg-paper/[0.02] px-3 py-2 ${visible ? tone : "border-[var(--line)] text-muted"}`}
            >
              <span className="w-14 shrink-0 font-mono text-[11px] uppercase">{s.actor}</span>
              <span className="min-w-0 text-[13px] text-paper/85">{s.text}</span>
            </motion.li>
          );
        })}
      </ol>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--line)] bg-black/25 p-3">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">Card ledger</p>
          <ul className="mt-2 space-y-1">
            <AnimatePresence initial={false}>
              {Array.from({ length: charges }, (_, i) => (
                <motion.li
                  key={`${mode}-c${i}`}
                  initial={reduce ? false : { opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={`font-mono text-[12px] ${i > 0 ? "text-rose-300" : "text-paper/85"}`}
                >
                  charge #{i + 1} · ₹500{i > 0 ? "  ← duplicate" : ""}
                </motion.li>
              ))}
            </AnimatePresence>
            {charges === 0 ? <li className="font-mono text-[12px] text-muted">empty</li> : null}
          </ul>
        </div>
        <div className="rounded-lg border border-[var(--line)] bg-black/25 p-3">
          <p className="font-mono text-[11px] uppercase tracking-wider text-muted">idempotency_keys</p>
          {mode === "key" && keyState ? (
            <div className="mt-2 space-y-1 font-mono text-[12px] text-paper/85">
              <p>key: pay_7f3a</p>
              <p>request_hash: 9c1e…</p>
              <p>
                status: <Chip tone={keyState === "completed" ? "good" : "warn"}>{keyState}</Chip>
              </p>
              <p>response: {keyState === "completed" ? "201 { id: pmt_88 }" : "—"}</p>
            </div>
          ) : (
            <p className="mt-2 font-mono text-[12px] text-muted">{mode === "key" ? "no row yet" : "not used"}</p>
          )}
        </div>
      </div>

      <Stats>
        <Stat label="Customer charged" value={`₹${charges * 500}`} tone={charges > 1 ? "bad" : "good"} />
        <Stat label="Requests sent" value={seen.filter((s) => s.actor === "client").length} tone="info" />
        <Stat label="Safe to retry" value={mode === "key" ? "yes" : "no"} tone={mode === "key" ? "good" : "bad"} />
      </Stats>

      <Caption tone={done ? (charges > 1 ? "bad" : "good") : undefined}>
        {!done
          ? "The charge succeeds, but the response never reaches the app. Should it retry?"
          : charges > 1
            ? "The retry looked like a brand-new payment, so the customer paid twice."
            : "The key turned the retry into a lookup. If a second request arrives while the first is still processing, return 409 and let the client retry later."}
      </Caption>
    </DemoShell>
  );
}
