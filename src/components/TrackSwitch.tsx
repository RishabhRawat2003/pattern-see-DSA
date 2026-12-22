"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function TrackSwitch() {
  const path = usePathname();
  const onSd = path.startsWith("/system-design");

  return (
    <div
      className="flex shrink-0 items-center rounded-full border border-[var(--line)] bg-paper/[0.03] p-0.5"
      role="navigation"
      aria-label="Learning track"
    >
      <Link
        href="/"
        className={`flex min-h-9 items-center rounded-full px-3 text-xs font-medium ${
          !onSd ? "bg-saffron text-ink" : "text-muted hover:text-paper"
        }`}
      >
        DSA
      </Link>
      <Link
        href="/system-design"
        className={`flex min-h-9 items-center rounded-full px-3 text-xs font-medium ${
          onSd ? "bg-saffron text-ink" : "text-muted hover:text-paper"
        }`}
      >
        System Design
      </Link>
    </div>
  );
}
