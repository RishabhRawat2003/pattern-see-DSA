import { ogCard, ogSize } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = `System Design roadmap — 8 weeks, 40 days · ${site.name}`;
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogCard({
    kicker: "System Design",
    title: "System Design before the diagrams.",
    subtitle: "An 8-week, 40-day roadmap from latency and CAP to sagas and real designs, with a live demo in every section.",
    footer: "8 weeks · 40 days · live demos",
  });
}
