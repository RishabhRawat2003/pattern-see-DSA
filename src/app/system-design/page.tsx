import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { SdHeroSketch } from "@/components/system-design/SdHeroSketch";
import {
  SdContinue,
  SdRoadmap,
  type RoadmapWeek,
} from "@/components/system-design/SdRoadmap";
import { sdWeeks } from "@/lib/system-design/curriculum";
import { sdNavWeeks } from "@/lib/system-design/nav";
import { absUrl, site } from "@/lib/site";

const description =
  "Free 8-week system design roadmap: 40 days of live demos covering CAP, APIs, databases, caching, Kafka, microservices and real interview designs.";

export const metadata: Metadata = {
  title: "System Design Roadmap: 8 Weeks of Live Demos",
  description,
  keywords: [
    "system design roadmap",
    "learn system design",
    "system design interview",
    "system design course",
    "CAP theorem",
    "load balancer",
    "caching strategies",
    "database sharding",
    "message queues",
    "microservices",
  ],
  alternates: { canonical: "/system-design" },
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: site.locale,
    title: `System Design roadmap · ${site.name}`,
    description,
    url: "/system-design",
  },
};

export default function SystemDesignHome() {
  // Only serializable fields cross into the client roadmap.
  const weeks: RoadmapWeek[] = sdWeeks
    .filter((w) => w.days.some((d) => d.ready))
    .map((w) => ({
      id: w.id,
      title: w.title,
      short: sdNavWeeks.find((n) => n.id === w.id)?.short ?? w.title,
      focus: w.focus,
      outcome: w.outcome,
      days: w.days
        .filter((d) => d.ready)
        .map((d) => ({
          slug: d.slug,
          day: d.day,
          title: d.title,
          summary: d.summary,
          sectionIds: (d.sections ?? []).map((s) => s.id),
        })),
    }));

  const demoCount = weeks.reduce(
    (n, w) => n + w.days.reduce((m, d) => m + d.sectionIds.length, 0),
    0,
  );

  return (
    <main className="relative mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-8 sm:px-6 sm:py-14 lg:py-16">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Course",
          name: "System Design roadmap",
          description,
          url: absUrl("/system-design"),
          inLanguage: "en",
          isAccessibleForFree: true,
          educationalLevel: "Intermediate",
          timeRequired: "P8W",
          provider: { "@type": "Organization", name: site.name, url: site.url },
          syllabusSections: weeks.map((w) => ({
            "@type": "Syllabus",
            name: `Week ${w.id}: ${w.title}`,
            description: w.outcome,
          })),
          hasPart: weeks.flatMap((w) =>
            w.days.map((d) => ({
              "@type": "LearningResource",
              name: d.title,
              url: absUrl(`/system-design/${d.slug}`),
            })),
          ),
        }}
      />
      {/* Hero */}
      <section className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
        <div className="relative">
          <div className="rise-in">
            <p className="kicker">{site.name} · System Design</p>
          </div>
          <div className="rise-in" style={{ animationDelay: "0.08s" }}>
            <h1 className="display mt-4 text-[clamp(2.15rem,8vw,3.6rem)] leading-[1.08] text-paper">
              System Design
              <em className="mt-1 block italic text-saffron">before the diagrams.</em>
            </h1>
          </div>
          <div className="rise-in" style={{ animationDelay: "0.16s" }}>
            <p className="mt-5 max-w-md text-[15px] leading-7 text-muted sm:mt-6 sm:text-[17px] sm:leading-8">
              Learn the vocabulary of scale, failure and data — then practise with
              animated walkthroughs and interview prompts. All {weeks.length} weeks are live.
            </p>
          </div>
          <div className="rise-in mt-7 sm:mt-8" style={{ animationDelay: "0.24s" }}>
            <SdContinue weeks={weeks} />
          </div>
          <div className="rise-in" style={{ animationDelay: "0.32s" }}>
            <dl className="mt-9 grid max-w-md grid-cols-3 gap-4 border-t border-[var(--line)] pt-6">
              {[
                { k: "weeks", v: weeks.length },
                { k: "days", v: weeks.reduce((n, w) => n + w.days.length, 0) },
                { k: "live demos", v: demoCount },
              ].map((s) => (
                <div key={s.k} className="min-w-0">
                  <dt className="font-mono text-[11px] text-muted">{s.k}</dt>
                  <dd className="display mt-1 text-2xl text-paper sm:text-3xl">{s.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="rise-in" style={{ animationDelay: "0.12s" }}>
          <SdHeroSketch />
        </div>
      </section>

      <SdRoadmap weeks={weeks} />
    </main>
  );
}
