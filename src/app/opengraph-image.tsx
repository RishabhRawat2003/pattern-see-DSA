import { ogCard, ogSize } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = `${site.name} — visual DSA patterns and system design`;
export const size = ogSize;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return ogCard({
    kicker: "Interview prep",
    title: "See every DSA pattern and system design idea unfold.",
    subtitle: "Step-by-step visualizations, live demos and interview prompts.",
    footer: "DSA patterns · 8-week system design",
  });
}
