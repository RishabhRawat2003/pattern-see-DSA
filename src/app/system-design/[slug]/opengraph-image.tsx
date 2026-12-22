import { allSdDays, getSdDay, getSdWeek } from "@/lib/system-design/curriculum";
import { ogCard, ogSize } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = `System Design lesson · ${site.name}`;
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return allSdDays().map((d) => ({ slug: d.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const day = getSdDay(slug);
  const week = day ? getSdWeek(day.week) : undefined;
  return ogCard({
    kicker: day ? `System Design · Week ${day.week} · Day ${day.day}` : "System Design",
    title: day?.title ?? "System Design",
    subtitle: day?.summary,
    footer: week ? week.title : undefined,
  });
}
