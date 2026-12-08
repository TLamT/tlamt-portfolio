import { cache } from "react"

import { githubRawBase } from "@/lib/github-url"
import { GENERATED, metaFor } from "@/lib/project-meta"
import readmeAssets from "@/lib/readme-assets.json"
import {
  GITHUB_HOME,
  GITHUB_USERNAME,
  PROJECT_META,
  type ProjectMeta,
} from "@/lib/projects"

const GITHUB_API = "https://api.github.com"
const REVALIDATE_SECONDS = 3600
const MAX_README_LENGTH = 12000

type GitHubRepo = {
  name: string
  full_name: string
  html_url: string
  homepage: string | null
  description: string | null
  language: string | null
  stargazers_count: number
  forks_count: number
  updated_at: string
  pushed_at: string
  default_branch: string
  topics: string[]
  fork: boolean
  archived: boolean
  private: boolean
}

export type Project = ProjectMeta & {
  repo: string
  repoUrl: string
  homepage: string | null
  language: string | null
  stars: number
  updatedAt: string
  defaultBranch: string
  topics: string[]
  /** False when GitHub is unavailable and we fell back to local metadata. */
  live: boolean
}

const SKIP = new Set(["tlamt-portfolio"])
const ASSET_MAP = readmeAssets as Record<string, string>
const ASSET_ENTRIES = Object.entries(ASSET_MAP).sort(
  ([a], [b]) => b.length - a.length
)

async function fetchGitHub(path: string): Promise<Response> {
  return fetch(`${GITHUB_API}${path}`, {
    headers: {
      Accept: "application/vnd.github+json",
      ...(process.env.GITHUB_TOKEN
        ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
        : {}),
    },
    next: { revalidate: REVALIDATE_SECONDS, tags: ["github"] },
  })
}

function sanitizeReadme(content: string, repo: string, branch: string): string {
  const rawBase = githubRawBase(repo, branch)

  const resolved = content
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/\son[a-z]+="[^"]*"/gi, "")
    .replace(/javascript:/gi, "")
    .replace(
      /(!?\[[^\]]*\]\()(\.\/|\/)?([^)\s]+)(\))/g,
      (_match, open: string, _lead: string | undefined, path: string, close: string) => {
        if (/^(https?:|#|mailto:)/i.test(path)) return `${open}${path}${close}`
        const url = new URL(path.replace(/^\.?\//, ""), rawBase).toString()
        return `${open}${url}${close}`
      }
    )

  return ASSET_ENTRIES.reduce(
    (text, [remote, local]) => text.split(remote).join(local),
    resolved
  ).slice(0, MAX_README_LENGTH)
}

export const getProjects = cache(async (): Promise<Project[]> => {
  const res = await fetchGitHub(`/users/${GITHUB_USERNAME}/repos?per_page=100`)
  if (!res.ok) {
    // Rate-limited or offline — local metadata is the graceful fallback.
    return [
      ...Object.values(PROJECT_META),
      ...Object.values(GENERATED).filter((meta) => !PROJECT_META[meta.id]),
    ].map(fromMeta)
  }

  const repos: GitHubRepo[] = await res.json()

  const visible: GitHubRepo[] = []
  for (const repo of repos) {
    if (repo.fork || repo.archived || repo.private || SKIP.has(repo.name)) {
      continue
    }
    // With copy or a description there is something to show. Otherwise only
    // keep the card if a README exists (the Action will write copy for it);
    // a repo with neither is hidden until it has something to say.
    if (metaFor(repo.name) || repo.description) {
      visible.push(repo)
    } else if (await getReadme(repo.name, repo.default_branch)) {
      visible.push(repo)
    }
  }

  return visible
    .map((r) => toProject(r))
    .sort((a, b) => {
      const featured = Number(Boolean(b.featured)) - Number(Boolean(a.featured))
      return featured || new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })
})

export const getProject = cache(
  async (slug: string): Promise<Project | null> => {
    const manual = PROJECT_META[slug]
    const auto = GENERATED[slug]

    // Unknown slug: only show it if the repo really exists and is public.
    if (!manual && !auto) {
      const res = await fetchGitHub(`/repos/${GITHUB_USERNAME}/${slug}`)
      if (!res.ok) return null
      const repo: GitHubRepo = await res.json()
      if (repo.private) return null
      return toProject(repo)
    }

    const res = await fetchGitHub(`/repos/${GITHUB_USERNAME}/${slug}`)
    if (!res.ok) {
      // Keep hand-written projects alive through a GitHub outage, but never
      // leave a dead link for a generated one.
      return manual ? fromMeta(manual) : null
    }

    const repo: GitHubRepo = await res.json()
    if (repo.private) return null
    return toProject(repo)
  }
)

export const getReadme = cache(
  async (
    repo: string,
    branch: string
  ): Promise<{ content: string; isMarkdown: boolean } | null> => {
    const load = async (name: string) => {
      const res = await fetch(
        `https://raw.githubusercontent.com/${GITHUB_USERNAME}/${repo}/${branch}/${name}`,
        { next: { revalidate: REVALIDATE_SECONDS } }
      )
      return res.ok ? sanitizeReadme(await res.text(), repo, branch) : null
    }

    const content = (await load("README.md")) ?? (await load("readme.md"))
    return content ? { content, isMarkdown: true } : null
  }
)

function fromMeta(meta: ProjectMeta): Project {
  return {
    ...meta,
    repo: meta.id,
    repoUrl: `${GITHUB_HOME}/${meta.id}`,
    homepage: meta.liveUrl ?? null,
    language: null,
    stars: 0,
    updatedAt: "",
    defaultBranch: "main",
    topics: [],
    live: false,
  }
}

function toProject(repo: GitHubRepo): Project {
  const meta = metaFor(repo.name)

  return {
    id: repo.name,
    name: meta?.name ?? repo.name,
    description:
      meta?.description ?? repo.description ?? "暫時未有描述，等我寫返先。",
    tags: meta?.tags ?? [repo.language ?? "未知"],
    featured: meta?.featured,
    nameEn: meta?.nameEn ?? repo.name,
    descriptionEn:
      meta?.descriptionEn ?? repo.description ?? "No description yet — I'll write one soon.",
    why: meta?.why ?? "",
    whyEn: meta?.whyEn ?? "",
    learned: meta?.learned ?? "",
    learnedEn: meta?.learnedEn ?? "",
    repo: repo.name,
    repoUrl: repo.html_url,
    homepage: meta?.liveUrl ?? repo.homepage,
    language: repo.language,
    stars: repo.stargazers_count,
    updatedAt: repo.pushed_at,
    defaultBranch: repo.default_branch,
    topics: repo.topics,
    live: true,
  }
}
