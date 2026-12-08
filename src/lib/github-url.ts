import { GITHUB_USERNAME } from "@/lib/projects"

export function githubRawBase(repo: string, branch: string): string {
  return `https://raw.githubusercontent.com/${GITHUB_USERNAME}/${repo}/${branch}/`
}
