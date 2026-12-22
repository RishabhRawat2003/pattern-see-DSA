"use client";

import { useState } from "react";
import { DemoShell } from "./DemoShell";
import { Caption, Code, Segmented, Stat, Stats } from "./kit";

type Strategy = "counter" | "random" | "hash";

const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

function base62(n: number): { code: string; steps: string[] } {
  if (n === 0) return { code: "0", steps: [] };
  let s = "";
  const steps: string[] = [];
  while (n > 0) {
    const r = n % 62;
    steps.push(`${n.toLocaleString("en-US")} % 62 = ${r} → '${ALPHABET[r]}'`);
    s = ALPHABET[r] + s;
    n = Math.floor(n / 62);
  }
  return { code: s, steps };
}

// small deterministic string hash (FNV-1a) for the demo
function fnv(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

const URLS = ["https://jobs.example.com/backend-engineer-pune?ref=mail", "https://example.org/blog/system-design-week-8"];

export function ShortCodeDemo() {
  const [strategy, setStrategy] = useState<Strategy>("counter");
  const [id, setId] = useState(125_000_000);
  const [urlIdx, setUrlIdx] = useState(0);

  const counter = base62(id);
  const hashCode = (() => {
    const r = base62(fnv(URLS[urlIdx]) % 62 ** 6);
    return r.code.padStart(6, "0");
  })();
  const randomCode = (() => {
    let x = (id * 2654435761) >>> 0;
    let s = "";
    for (let i = 0; i < 7; i++) {
      s += ALPHABET[x % 62];
      x = Math.floor(x / 62) + ((x * 31) >>> 0);
    }
    return s;
  })();

  const code = strategy === "counter" ? counter.code : strategy === "random" ? randomCode : hashCode;

  return (
    <DemoShell title="Generating short codes">
      <Segmented
        label="Strategy"
        value={strategy}
        onChange={setStrategy}
        options={[
          { value: "counter", label: "Counter + Base62" },
          { value: "random", label: "Random 7 chars" },
          { value: "hash", label: "Hash of URL" },
        ]}
      />

      {strategy === "hash" ? (
        <div className="mt-3">
          <Segmented
            label="URL"
            value={String(urlIdx) as "0" | "1"}
            onChange={(v) => setUrlIdx(Number(v))}
            options={[
              { value: "0", label: "job link" },
              { value: "1", label: "blog post" },
            ]}
          />
        </div>
      ) : (
        <label className="mt-3 grid gap-1 text-xs text-muted">
          <span className="flex justify-between font-mono">
            <span>{strategy === "counter" ? "Next ID from counter" : "Seed"}</span>
            <span className="text-paper">{id.toLocaleString("en-US")}</span>
          </span>
          <input
            type="range"
            min={1}
            max={3_500_000_000}
            step={1_000_003}
            value={id}
            onChange={(e) => setId(Number(e.target.value))}
            className="min-h-8 accent-[var(--saffron)]"
          />
        </label>
      )}

      <p className="mt-4 text-center font-mono text-lg text-paper">
        sho.rt/<span className="text-saffron">{code}</span>
      </p>

      {strategy === "counter" ? (
        <Code className="mt-3">{counter.steps.join("\n") + `\nread remainders bottom-up → ${counter.code}`}</Code>
      ) : strategy === "hash" ? (
        <Code className="mt-3">{`fnv1a("${URLS[urlIdx].slice(0, 38)}…") mod 62^6\n→ ${hashCode}  (same URL always gives the same code)`}</Code>
      ) : (
        <Code className="mt-3">{`7 random Base62 chars → ${randomCode}\nINSERT … ON CONFLICT (code) DO NOTHING → retry on collision`}</Code>
      )}

      <Stats>
        <Stat label="Code space" value={strategy === "hash" ? "62⁶ ≈ 57B" : "62⁷ ≈ 3.5T"} tone="info" />
        <Stat
          label="Collisions"
          value={strategy === "counter" ? "impossible" : strategy === "random" ? "rare → retry" : "possible → probe"}
          tone={strategy === "counter" ? "good" : "warn"}
        />
        <Stat label="Guessable" value={strategy === "counter" ? "yes (sequential)" : "no"} tone={strategy === "counter" ? "warn" : "good"} />
      </Stats>

      <Caption>
        {strategy === "counter"
          ? "A unique counter (DB sequence, or ranges handed out to each app server) guarantees no collisions, but codes are sequential and enumerable — shuffle the ID first if that matters."
          : strategy === "random"
            ? "Random codes are unguessable; a unique constraint catches the rare collision and the server retries. Simple and stateless."
            : "Hashing deduplicates identical URLs for free, but truncating the hash makes collisions possible, and different users shortening the same URL share a code."}
      </Caption>
    </DemoShell>
  );
}
