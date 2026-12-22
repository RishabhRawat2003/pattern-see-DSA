"use client";

import Link from "next/link";
import { sdNavWeeks } from "@/lib/system-design/nav";
import { usePathname } from "next/navigation";
import { site } from "@/lib/site";

export function Footer() {
  const path = usePathname();
  const onSd = path.startsWith("/system-design");
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 mt-auto border-t border-[var(--line)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-8">
        <div>
          <p className="display text-lg text-paper/90">{site.name}</p>
          <p className="mt-1 text-xs">
            {onSd ? "System Design roadmap" : site.tagline}
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-4 gap-y-0 font-mono text-xs">
          {onSd ? (
            <>
              <Link href="/system-design" className="inline-flex min-h-10 items-center hover:text-paper">
                Roadmap
              </Link>
              {sdNavWeeks.map((w) => (
                <Link
                  key={w.id}
                  href={`/system-design/${w.first}`}
                  title={w.short}
                  className="inline-flex min-h-10 items-center hover:text-paper"
                >
                  W{w.id}
                </Link>
              ))}
            </>
          ) : (
            <>
              <Link href="/level/1" className="inline-flex min-h-10 items-center hover:text-paper">
                Level 1
              </Link>
              <Link href="/system-design" className="inline-flex min-h-10 items-center hover:text-paper">
                System Design
              </Link>
              <Link href="/review" className="inline-flex min-h-10 items-center hover:text-paper">
                Review
              </Link>
              <Link href="/patterns/two-pointers" className="inline-flex min-h-10 items-center hover:text-paper">
                Two Pointers
              </Link>
            </>
          )}
          <span>© {year}</span>
        </nav>
      </div>
    </footer>
  );
}
