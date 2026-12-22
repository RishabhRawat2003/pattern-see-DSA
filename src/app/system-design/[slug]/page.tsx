import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { SdDayView } from "@/components/system-design/SdDayView";
import {
  allSdDays,
  getAdjacentDays,
  getSdDay,
  sdWeeks,
} from "@/lib/system-design/curriculum";
import { seoDescription, seoTitle } from "@/lib/seo";
import { absUrl, site } from "@/lib/site";

// Every day is prerendered; any other slug is a real 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return allSdDays().map((d) => ({ slug: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const day = getSdDay(slug);
  if (!day) return { title: "Day not found", robots: { index: false } };
  const week = sdWeeks.find((w) => w.id === day.week);
  const topics = (day.sections ?? []).map((s) => s.title);
  const title = seoTitle(day.title, [" — System Design Guide", " — System Design"]);
  const description = seoDescription(
    day.summary,
    `Covers ${topics.join(", ")}.`,
    "With live demos and interview questions.",
  );
  return {
    title: { absolute: title },
    description,
    keywords: [...topics, week?.title ?? "", "system design", "system design interview", site.name].filter(Boolean),
    alternates: { canonical: `/system-design/${day.slug}` },
    openGraph: {
      type: "article",
      siteName: site.name,
      locale: site.locale,
      title,
      description,
      url: `/system-design/${day.slug}`,
      section: week?.title,
      tags: topics,
    },
  };
}

export default async function SystemDesignDayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const day = getSdDay(slug);
  if (!day) notFound();
  const { prev, next } = getAdjacentDays(slug);
  const week = sdWeeks.find((w) => w.id === day.week);
  const stats = [
    { n: day.sections?.length ?? 0, label: "sections" },
    { n: day.checkpoints?.length ?? 0, label: "self-checks" },
    { n: day.interviewQs?.length ?? 0, label: "interview Qs" },
  ].filter((s) => s.n > 0);

  return (
    <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 pb-16 pt-6 sm:px-6 sm:pt-8">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "LearningResource",
              name: day.title,
              description: day.summary,
              url: absUrl(`/system-design/${day.slug}`),
              inLanguage: "en",
              isAccessibleForFree: true,
              learningResourceType: "Interactive lesson",
              educationalLevel: "Intermediate",
              teaches: (day.sections ?? []).map((s) => s.title),
              isPartOf: {
                "@type": "Course",
                name: `System Design roadmap · ${site.name}`,
                url: absUrl("/system-design"),
              },
              provider: { "@type": "Organization", name: site.name, url: site.url },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "System Design", item: absUrl("/system-design") },
                ...(week
                  ? [{ "@type": "ListItem", position: 2, name: `Week ${week.id}: ${week.title}`, item: absUrl(`/system-design#week-${week.id}`) }]
                  : []),
                { "@type": "ListItem", position: week ? 3 : 2, name: day.title, item: absUrl(`/system-design/${day.slug}`) },
              ],
            },
          ],
        }}
      />
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 font-mono text-xs text-muted"
      >
        <Link href="/system-design" className="-my-2 inline-flex min-h-10 items-center rounded hover:text-paper">
          System Design
        </Link>
        <span aria-hidden>/</span>
        <Link href="/system-design" className="-my-2 inline-flex min-h-10 items-center rounded hover:text-paper">
          Week {day.week}
          {week ? ` · ${week.title}` : ""}
        </Link>
        <span aria-hidden>/</span>
        <span className="text-paper/85" aria-current="page">
          Day {day.day}
        </span>
      </nav>

      <header className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-10">
        <div className="min-w-0 max-w-3xl">
          <p className="kicker">
            Week {day.week} · Day {day.day}
          </p>
          <h1 className="display mt-3 text-[clamp(2rem,6vw,3.25rem)] leading-[1.05] text-paper">
            {day.title}
          </h1>
          <p className="mt-4 text-base leading-7 text-muted">{day.summary}</p>
        </div>

        {week ? (
          <nav aria-label={`Week ${week.id} days`} className="lg:pb-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
              This week
            </p>
            <ol className="mt-2 flex gap-1.5">
              {week.days.map((d) => {
                const current = d.slug === day.slug;
                const base =
                  "grid h-11 w-11 place-items-center rounded-xl border font-mono text-xs transition-colors";
                return (
                  <li key={d.slug}>
                    {d.ready && !current ? (
                      <Link
                        href={`/system-design/${d.slug}`}
                        title={d.title}
                        aria-label={`Day ${d.day}: ${d.title}`}
                        className={`${base} border-[var(--line)] bg-paper/[0.03] text-paper/80 hover:border-saffron/40 hover:text-paper`}
                      >
                        D{d.day}
                      </Link>
                    ) : (
                      <span
                        title={d.title}
                        aria-current={current ? "page" : undefined}
                        className={`${base} ${
                          current
                            ? "border-saffron bg-saffron text-ink"
                            : "border-dashed border-[var(--line)] text-muted/50"
                        }`}
                      >
                        D{d.day}
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        ) : null}
      </header>

      {day.outcome ? (
        <section
          aria-label="Today's outcome"
          className="surface mt-8 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:gap-6 sm:p-6"
        >
          <span
            aria-hidden
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-saffron/12 text-saffron"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="5" />
              <circle cx="12" cy="12" r="1.4" fill="currentColor" />
            </svg>
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-saffron">
              By the end of today
            </p>
            <p className="mt-1.5 text-[15px] leading-7 text-paper/90">{day.outcome}</p>
          </div>
          {stats.length ? (
            <dl className="flex shrink-0 gap-5 border-t border-[var(--line)] pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
              {stats.map((s) => (
                <div key={s.label}>
                  <dt className="sr-only">{s.label}</dt>
                  <dd className="display text-2xl leading-none text-paper">{s.n}</dd>
                  <dd className="mt-1 text-xs text-muted">{s.label}</dd>
                </div>
              ))}
            </dl>
          ) : null}
        </section>
      ) : null}

      <SdDayView key={day.slug} day={day} prev={prev} next={next} />
    </main>
  );
}
