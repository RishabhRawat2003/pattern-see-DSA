export const site = {
  name: "Patternsee",
  tagline: "See every DSA pattern",
  description:
    "Visual coding interview prep: 90 animated DSA patterns, from two pointers to graphs and DP, plus a free 8-week system design roadmap with live demos.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://patternsee.dev",
  locale: "en_IN",
} as const;

export function absUrl(path = "/") {
  return new URL(path, site.url).toString();
}
