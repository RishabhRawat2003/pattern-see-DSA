"use client";

import type { ReactNode } from "react";

export function DemoShell({
  title,
  children,
  controls,
}: {
  title: string;
  children: ReactNode;
  controls?: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[#0e0d0c] shadow-[inset_0_1px_0_rgba(244,236,225,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[linear-gradient(180deg,rgba(255,248,238,0.04),transparent)] px-3 py-3 sm:px-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-saffron">
            Play with it
          </p>
          <p className="mt-0.5 text-sm font-medium text-paper">{title}</p>
        </div>
        {controls ? (
          <div className="flex flex-wrap items-center gap-1.5">{controls}</div>
        ) : null}
      </div>
      <div className="px-3 py-4 sm:px-5 sm:py-5">{children}</div>
    </div>
  );
}

export function DemoBtn({
  active,
  onClick,
  children,
  primary,
}: {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active === undefined ? undefined : active}
      className={`min-h-8 cursor-pointer rounded-full px-3 py-1 text-xs transition-colors ${
        active || primary
          ? "bg-saffron text-ink"
          : "border border-[var(--line)] bg-paper/[0.03] text-muted hover:text-paper"
      }`}
    >
      {children}
    </button>
  );
}
