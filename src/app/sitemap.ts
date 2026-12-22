import { allPatterns, levels } from "@/lib/curriculum";
import { site } from "@/lib/site";
import { allSdDays } from "@/lib/system-design/curriculum";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  // No lastModified: a build timestamp would claim every page changed on each deploy.
  return [
    {
      url: site.url,
      changeFrequency: "weekly",
      priority: 1,
    },
    ...levels.map((level) => ({
      url: `${site.url}/level/${level.id}`,
      changeFrequency: "weekly" as const,
      priority: level.ready ? 0.9 : 0.4,
    })),
    ...allPatterns().map((pattern) => ({
      url: `${site.url}/patterns/${pattern.slug}`,
      changeFrequency: "monthly" as const,
      priority: pattern.ready ? 0.8 : 0.3,
    })),
    {
      url: `${site.url}/system-design`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...allSdDays()
      .filter((day) => day.ready)
      .map((day) => ({
        url: `${site.url}/system-design/${day.slug}`,
        changeFrequency: "monthly" as const,
        priority: 0.8,
      })),
  ];
}
