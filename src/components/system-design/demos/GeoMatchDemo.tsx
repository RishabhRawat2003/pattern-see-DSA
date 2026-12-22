"use client";

import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { useMemo, useState } from "react";
import { DemoShell } from "./DemoShell";
import { C, Caption, MONO, Segmented, Stat, Stats, prand } from "./kit";

type Mode = "scan" | "cell" | "ring";

const N = 6; // 6×6 grid of cells
const CELL = 60;
const SIZE = N * CELL;
const RIDER = { x: 3 * CELL + 8, y: 2 * CELL + 50 }; // near the bottom-left edge of cell (3,2)

const DRIVERS = Array.from({ length: 40 }, (_, i) => {
  let x = Math.round(6 + prand(i * 11 + 5) * (SIZE - 12));
  const y = Math.round(6 + prand(i * 17 + 9) * (SIZE - 12));
  // Keep random drivers clear of the rider so the two planted drivers below
  // decide the outcome (the boundary case is the point of the demo).
  if (Math.hypot(x - RIDER.x, y - RIDER.y) < 70) x = (x + SIZE / 2) % SIZE;
  return { id: i, x, y };
});
// Put one driver just across the cell boundary (closest overall) and one farther inside the rider's cell.
DRIVERS[0] = { id: 0, x: 3 * CELL - 6, y: 2 * CELL + 52 };
DRIVERS[1] = { id: 1, x: 3 * CELL + 50, y: 2 * CELL + 8 };

const cellOf = (p: { x: number; y: number }) => ({ cx: Math.floor(p.x / CELL), cy: Math.floor(p.y / CELL) });
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

export function GeoMatchDemo() {
  const reduce = useReducedMotion();
  const [mode, setMode] = useState<Mode>("ring");
  const rc = cellOf(RIDER);

  const result = useMemo(() => {
    const inScope = (d: { x: number; y: number }) => {
      if (mode === "scan") return true;
      const c = cellOf(d);
      const r = mode === "cell" ? 0 : 1;
      return Math.abs(c.cx - rc.cx) <= r && Math.abs(c.cy - rc.cy) <= r;
    };
    const checked = DRIVERS.filter(inScope);
    const best = checked.reduce((a, b) => (dist(b, RIDER) < dist(a, RIDER) ? b : a), checked[0]);
    const trueBest = DRIVERS.reduce((a, b) => (dist(b, RIDER) < dist(a, RIDER) ? b : a));
    return { checked, best, trueBest };
  }, [mode, rc.cx, rc.cy]);

  const scopeCells: { cx: number; cy: number }[] = [];
  if (mode !== "scan") {
    const r = mode === "cell" ? 0 : 1;
    for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) scopeCells.push({ cx: rc.cx + dx, cy: rc.cy + dy });
  }
  const optimal = result.best?.id === result.trueBest.id;
  const km = (d: number) => `${(d / 30).toFixed(2)} km`;

  return (
    <DemoShell title="Find the nearest driver · 40 drivers on a geohash grid">
      <Segmented
        label="Search"
        value={mode}
        onChange={setMode}
        options={[
          { value: "scan", label: "Scan every driver" },
          { value: "cell", label: "Rider's cell only" },
          { value: "ring", label: "Cell + 8 neighbours" },
        ]}
      />

      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto mt-4 block w-full max-w-[360px]" role="img" aria-label={`Matched driver ${result.best?.id} at ${km(dist(result.best, RIDER))}`}>
        {Array.from({ length: N * N }, (_, i) => {
          const cx = i % N;
          const cy = Math.floor(i / N);
          const on = scopeCells.some((c) => c.cx === cx && c.cy === cy);
          return (
            <rect
              key={i}
              x={cx * CELL}
              y={cy * CELL}
              width={CELL}
              height={CELL}
              fill={on ? "rgba(232,177,90,0.10)" : "transparent"}
              stroke={on ? "rgba(232,177,90,0.5)" : C.faint}
            />
          );
        })}
        {Array.from({ length: N * N }, (_, i) => (
          <text key={`t${i}`} x={(i % N) * CELL + 4} y={Math.floor(i / N) * CELL + 11} fill={C.muted} fontSize={7} fontFamily={MONO} opacity={0.6}>
            tdr{String.fromCharCode(97 + (i % N))}{Math.floor(i / N)}
          </text>
        ))}
        {DRIVERS.map((d) => {
          const checked = result.checked.includes(d);
          const best = result.best?.id === d.id;
          return (
            <circle
              key={d.id}
              cx={d.x}
              cy={d.y}
              r={best ? 6 : 3.5}
              fill={best ? C.jade : checked ? C.sky : "rgba(244,236,225,0.25)"}
              stroke={d.id === result.trueBest.id && !optimal ? C.rose : "none"}
              strokeWidth={2}
            />
          );
        })}
        {result.best ? (
          <motion.line
            key={`${mode}-line`}
            x1={RIDER.x}
            y1={RIDER.y}
            x2={result.best.x}
            y2={result.best.y}
            stroke={C.jade}
            strokeWidth={1.5}
            strokeDasharray="4 3"
            initial={reduce ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
          />
        ) : null}
        <circle cx={RIDER.x} cy={RIDER.y} r={7} fill={C.saffron} />
        <text x={RIDER.x + 10} y={RIDER.y + 4} fill={C.saffron} fontSize={10} fontFamily={MONO}>rider</text>
      </svg>

      <Stats>
        <Stat label="Drivers checked" value={`${result.checked.length} / ${DRIVERS.length}`} tone={mode === "scan" ? "bad" : "good"} hint={mode === "scan" ? "500k in a real city" : "only nearby cells"} />
        <Stat label="Matched distance" value={km(dist(result.best, RIDER))} tone={optimal ? "good" : "warn"} />
        <Stat label="Truly nearest?" value={optimal ? "yes" : "no — missed"} tone={optimal ? "good" : "bad"} />
      </Stats>

      <Caption tone={optimal ? (mode === "scan" ? "warn" : "good") : "bad"}>
        {mode === "scan"
          ? "Correct, but checking every driver on every request does not scale to a city with hundreds of thousands of moving drivers."
          : mode === "cell"
            ? "Fast, but the rider sits near a cell edge: the closest driver (red ring) is just across the boundary and gets missed."
            : "Searching the rider's cell and its 8 neighbours checks a handful of drivers and still finds the true nearest one. If empty, expand the ring."}
      </Caption>
    </DemoShell>
  );
}
