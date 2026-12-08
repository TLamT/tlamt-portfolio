// Server-side only: imports machine-owned copy. Do not import from a client component.
import generated from "@/lib/generated-projects.json"
import { PROJECT_META, type ProjectMeta } from "@/lib/projects"

export const GENERATED = generated as Record<string, ProjectMeta>

export const MERGED_META: Record<string, ProjectMeta> = {
  ...GENERATED,
  ...PROJECT_META,
}

export const MERGED_IDS = Object.keys(MERGED_META)

export function metaFor(slug: string): ProjectMeta | undefined {
  return PROJECT_META[slug] ?? GENERATED[slug]
}
