"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useState } from "react";
import { DemoBtn, DemoShell } from "../DemoShell";
import { C, Caption, MONO, Segmented, Stage, Stat, Stats, type Tone, useTicker } from "../kit";

/**
 * Step-through sequence diagram. Each scenario is a list of messages between
 * actors (lifelines); the learner plays or steps through them.
 */

export type FlowStep = {
  from: string;
  to: string;
  /** Short arrow label, ideally ≤ 32 characters. */
  label: string;
  /** Caption explaining this step. */
  note: string;
  tone?: Tone;
  /** Message never arrives (drawn half-way with a cross). */
  lost?: boolean;
};

export type FlowScenario = {
  id: string;
  label: string;
  steps: FlowStep[];
  outcome: { tone: Tone; text: string };
  stats?: { label: string; value: string; tone?: Tone; hint?: string }[];
};

export type FlowConfig = {
  title: string;
  actors: { id: string; label: string; sub?: string }[];
  scenarios: FlowScenario[];
  scenarioLabel?: string;
};

const TONE_COLOR: Record<Tone, string> = {
  good: C.jade,
  warn: C.saffron,
  bad: C.rose,
  info: C.sky,
  neutral: "rgba(244,236,225,0.7)",
};

const TOP = 54;
const ROW = 30;

export function FlowDemo({ config }: { config: FlowConfig }) {
  const reduce = useReducedMotion();
  const [sid, setSid] = useState(config.scenarios[0].id);
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const sc = config.scenarios.find((s) => s.id === sid) ?? config.scenarios[0];
  const steps = sc.steps;
  const done = step >= steps.length - 1;

  const n = config.actors.length;
  const xOf = (id: string) => {
    const i = config.actors.findIndex((a) => a.id === id);
    return n === 1 ? 210 : 46 + (i * 328) / (n - 1);
  };
  const height = TOP + steps.length * ROW + 18;

  const advance = () =>
    setStep((s) => {
      if (s >= steps.length - 1) {
        setPlaying(false);
        return s;
      }
      return s + 1;
    });
  useTicker(playing, reduce ? 500 : 1150, advance);

  const choose = (id: string) => {
    setSid(id);
    setStep(-1);
    setPlaying(false);
  };

  const cur = step >= 0 ? steps[step] : undefined;

  return (
    <DemoShell
      title={config.title}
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
          <DemoBtn onClick={() => choose(sid)}>Reset</DemoBtn>
        </>
      }
    >
      {config.scenarios.length > 1 ? (
        <Segmented
          label={config.scenarioLabel ?? "Scenario"}
          value={sid}
          onChange={choose}
          options={config.scenarios.map((s) => ({ value: s.id, label: s.label }))}
        />
      ) : null}

      <Stage className="mt-3">
        <svg
          viewBox={`0 0 420 ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label={`${sc.label}: ${steps.length} steps between ${config.actors.map((a) => a.label).join(", ")}`}
        >
          <defs>
            {(Object.keys(TONE_COLOR) as Tone[]).map((t) => (
              <marker key={t} id={`flow-arrow-${t}`} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0,0 L8,4 L0,8 z" fill={TONE_COLOR[t]} />
              </marker>
            ))}
          </defs>

          {config.actors.map((a) => {
            const x = xOf(a.id);
            const w = Math.min(88, 328 / Math.max(1, n - 1) - 6, 120);
            return (
              <g key={a.id}>
                <line x1={x} x2={x} y1={TOP - 8} y2={height - 6} stroke={C.faint} strokeDasharray="3 4" />
                <rect x={x - w / 2} y={8} width={w} height={a.sub ? 34 : 28} rx={8} fill="rgba(20,18,16,0.95)" stroke="rgba(244,236,225,0.22)" />
                <text x={x} y={a.sub ? 23 : 26} textAnchor="middle" fill={C.paper} fontSize={10.5} fontFamily={MONO}>
                  {a.label}
                </text>
                {a.sub ? (
                  <text x={x} y={35} textAnchor="middle" fill={C.muted} fontSize={8.5} fontFamily={MONO}>
                    {a.sub}
                  </text>
                ) : null}
              </g>
            );
          })}

          {steps.map((s, i) => {
            if (i > step) return null;
            const y = TOP + i * ROW + 16;
            const x1 = xOf(s.from);
            const x2 = xOf(s.to);
            const tone = s.tone ?? "neutral";
            const color = TONE_COLOR[tone];
            const active = i === step;
            const self = s.from === s.to;
            const endX = s.lost ? x1 + (x2 - x1) * 0.55 : x2 + (x2 > x1 ? -4 : 4);
            const labelX = (x1 + x2) / 2;
            return (
              <motion.g
                key={`${sid}-${i}`}
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: active ? 1 : 0.55 }}
                transition={{ duration: 0.25 }}
              >
                {self ? (
                  <path
                    d={x1 > 300 ? `M${x1},${y - 6} h-18 v10 h16` : `M${x1},${y - 6} h18 v10 h-16`}
                    fill="none"
                    stroke={color}
                    strokeWidth={active ? 1.6 : 1.1}
                    markerEnd={`url(#flow-arrow-${tone})`}
                  />
                ) : (
                  <motion.line
                    x1={x1}
                    y1={y}
                    y2={y}
                    stroke={color}
                    strokeWidth={active ? 1.6 : 1.1}
                    strokeDasharray={s.lost ? "4 3" : undefined}
                    markerEnd={s.lost ? undefined : `url(#flow-arrow-${tone})`}
                    initial={reduce ? { x2: endX } : { x2: x1 }}
                    animate={{ x2: endX }}
                    transition={{ duration: reduce ? 0 : 0.45, ease: "easeOut" }}
                  />
                )}
                {s.lost ? (
                  <text x={endX + 2} y={y + 4} fill={C.rose} fontSize={12} fontFamily={MONO}>
                    ×
                  </text>
                ) : null}
                <text
                  x={self ? (x1 > 300 ? x1 - 24 : x1 + 24) : labelX}
                  y={self ? y + 2 : y - 5}
                  textAnchor={self ? (x1 > 300 ? "end" : "start") : "middle"}
                  fill={active ? C.paper : C.muted}
                  fontSize={9.5}
                  fontFamily={MONO}
                >
                  {s.label}
                </text>
              </motion.g>
            );
          })}
        </svg>
      </Stage>

      <Caption tone={done ? sc.outcome.tone : cur?.tone === "bad" ? "bad" : undefined}>
        {cur
          ? `${step + 1}/${steps.length} · ${cur.note}${done ? ` — ${sc.outcome.text}` : ""}`
          : "Press Play or Step to walk through the messages."}
      </Caption>

      {sc.stats?.length ? (
        <Stats>
          {sc.stats.map((s) => (
            <Stat key={s.label} label={s.label} value={done ? s.value : "…"} tone={done ? s.tone : "neutral"} hint={done ? s.hint : undefined} />
          ))}
        </Stats>
      ) : null}
    </DemoShell>
  );
}
