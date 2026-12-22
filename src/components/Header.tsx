"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { SessionMenu } from "@/components/SessionMenu";
import { TrackSwitch } from "@/components/TrackSwitch";
import { sdNavWeeks } from "@/lib/system-design/nav";

type NavLink = { href: string; label: string; name: string; live: boolean; match?: string };

const dsaLinks: NavLink[] = [
  { href: "/level/1", label: "01", name: "Must-Have", live: true },
  { href: "/level/2", label: "02", name: "Strong Mid", live: true },
  { href: "/level/3", label: "03", name: "Product", live: true },
];

const sdLinks: NavLink[] = [
  { href: "/system-design", label: "SD", name: "Roadmap", live: true },
  ...sdNavWeeks.map((w) => ({
    href: `/system-design/${w.first}`,
    label: `W${w.id}`,
    name: w.short,
    live: true,
    match: `/system-design/w${w.id}-`,
  })),
];

function isActive(l: NavLink, path: string) {
  if (!l.live) return false;
  if (l.href === "/system-design") return path === "/system-design";
  return path.startsWith(l.match ?? l.href);
}

export function Header() {
  const path = usePathname();
  const onSd = path.startsWith("/system-design");
  const links = onSd ? sdLinks : dsaLinks;
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition-colors duration-300 ${
        scrolled
          ? "border-b border-[var(--line)] bg-[#100f0e]/80 backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex h-14 min-w-0 max-w-6xl items-center gap-2 px-3 sm:h-[4.25rem] sm:gap-3 sm:px-6">
        <Link
          href={onSd ? "/system-design" : "/"}
          className="flex min-w-0 shrink items-center gap-2 sm:gap-2.5"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-saffron text-ink sm:h-9 sm:w-9">
            <span className="display text-base leading-none sm:text-lg">∇</span>
          </span>
          <span className="min-w-0 leading-tight">
            <span className="hidden truncate text-sm font-semibold tracking-tight text-paper min-[400px]:block sm:text-[15px]">
              Patternsee
            </span>
            <span className="hidden text-[11px] text-muted sm:block">
              {onSd ? "System Design" : "Visual DSA"}
            </span>
          </span>
        </Link>

        <div className="hidden md:block">
          <TrackSwitch />
        </div>

        <nav
          className="mx-auto hidden items-center rounded-full border border-[var(--line)] bg-paper/[0.03] p-1 lg:flex"
          aria-label={onSd ? "System design" : "Interview levels"}
        >
          {links.map((l) => {
            const active = isActive(l, path);
            const className = `flex min-h-8 items-center gap-2 rounded-full ${onSd ? "px-2.5" : "px-3.5"} py-1.5 text-[13px] transition ${
              active
                ? "bg-saffron text-ink shadow-sm"
                : l.live
                  ? "text-muted hover:text-paper"
                  : "cursor-not-allowed text-muted/40"
            }`;
            return (
              <Link
                key={l.href}
                href={l.href}
                prefetch={onSd ? false : undefined}
                title={onSd ? `${l.label} · ${l.name}` : undefined}
                aria-label={onSd && !active && l.label !== "SD" ? `Week ${l.label.slice(1)}: ${l.name}` : undefined}
                aria-current={active ? "page" : undefined}
                className={className}
              >
                <span className="font-mono text-[10px] opacity-80">{l.label}</span>
                {!onSd || active || l.label === "SD" ? <span>{l.name}</span> : null}
              </Link>
            );
          })}
        </nav>

        <nav
          className="ml-auto hidden min-w-0 items-center gap-0.5 sm:flex sm:gap-1 lg:hidden"
          aria-label={onSd ? "System design" : "Interview levels"}
        >
          {(onSd ? links.filter((l) => l.label === "SD" || isActive(l, path)) : links).map((l) => {
            const active = isActive(l, path);
            const className = `grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-[11px] sm:h-9 sm:w-9 sm:text-xs ${
              active ? "bg-saffron text-ink" : "text-muted"
            }`;
            return (
              <Link
                key={l.href}
                href={l.href}
                title={l.name}
                aria-label={l.label === "SD" ? "Roadmap" : `Week ${l.label.slice(1)}: ${l.name}`}
                aria-current={active ? "page" : undefined}
                className={className}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:ml-0 sm:gap-2 lg:ml-auto">
          <div className="md:hidden">
            <TrackSwitch />
          </div>
          <SessionMenu />
          {!onSd ? (
            <>
              <Link
                href="/playground"
                className="hidden min-h-10 items-center px-1 text-xs text-muted hover:text-paper sm:inline-flex"
              >
                Code lab
              </Link>
              <Link
                href="/review"
                className="hidden min-h-10 items-center px-1 text-xs text-muted hover:text-paper sm:inline-flex"
              >
                Review
              </Link>
            </>
          ) : null}
          <Link
            href={
              onSd
                ? "/system-design/w1-d1-performance-scaling"
                : "/patterns/two-pointers"
            }
            className="btn btn-primary !min-h-10 !rounded-full px-3.5 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-[13px]"
          >
            Start
          </Link>
        </div>
      </div>
    </header>
  );
}
