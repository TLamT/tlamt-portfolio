import type { MetadataRoute } from "next"

import { MERGED_IDS } from "@/lib/project-meta"
import { SITE_URL } from "@/lib/site"

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL.replace(/\/$/, "")

  const pages = [
    { path: "", priority: 1 },
    ...MERGED_IDS.map((slug) => ({
      path: `/projects/${slug}`,
      priority: 0.7,
    })),
  ]

  return pages.map(({ path, priority }) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: path === "" ? ("weekly" as const) : ("monthly" as const),
    priority,
    alternates: {
      languages: {
        "zh-HK": `${base}${path}`,
        en: `${base}${path}?lang=en`,
      },
    },
  }))
}
