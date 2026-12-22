import { allPatterns, getGroupByPattern, getPattern } from "@/lib/curriculum";
import { ogCard, ogSize } from "@/lib/og";
import { patternName } from "@/lib/seo";
import { site } from "@/lib/site";

export const alt = `DSA pattern walkthrough · ${site.name}`;
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return allPatterns().map((p) => ({ slug: p.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const pattern = getPattern(slug);
  return ogCard({
    kicker: pattern ? `DSA · Level ${pattern.level}` : "DSA",
    title: pattern ? patternName(pattern) : "DSA patterns",
    subtitle: pattern?.intuition,
    footer: getGroupByPattern(slug)?.group.title,
  });
}
