import { getLevel, levels } from "@/lib/curriculum";
import { ogCard, ogSize } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = `DSA patterns by level · ${site.name}`;
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return levels.map((l) => ({ id: String(l.id) }));
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const level = getLevel(Number(id));
  return ogCard({
    kicker: `DSA · Level ${id}`,
    title: level ? `${level.title} DSA patterns` : "DSA patterns",
    subtitle: level?.groups.map((g) => g.title).join(", "),
    footer: level?.band,
  });
}
