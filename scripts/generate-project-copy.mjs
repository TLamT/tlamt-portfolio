import path from "node:path"
import { readFile as fsReadFile, writeFile as fsWriteFile } from "node:fs/promises"
import { pathToFileURL } from "node:url"

import {
  buildPrompt,
  computeSourceHash,
  deriveTags,
  parseGeneratedCopy,
  planWork,
} from "./lib/project-copy.mjs"

const GITHUB_API = "https://api.github.com"
const GITHUB_RAW = "https://raw.githubusercontent.com"
const USERNAME = "TLamT"
const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1"
const DEFAULT_MODEL = "google/gemma-4-31b-it:free"

function parseArgs(args) {
  const parsed = { dryRun: false, force: false, only: null }
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg === "--dry-run") parsed.dryRun = true
    else if (arg === "--force") parsed.force = true
    else if (arg === "--only") {
      parsed.only = args[i + 1] ?? null
      i += 1
    }
  }
  return parsed
}

function manualKeysFrom(source) {
  return new Set(
    [...String(source).matchAll(/^\s{2}"?([A-Za-z0-9_-]+)"?:\s*\{/gm)].map(
      (match) => match[1]
    )
  )
}

async function fetchReadme({ repo, fetchImpl }) {
  const branches = [
    repo.default_branch,
    "main",
    "master",
  ].filter((branch, index, all) => branch && all.indexOf(branch) === index)

  for (const branch of branches) {
    for (const file of ["README.md", "readme.md"]) {
      const url = `${GITHUB_RAW}/${USERNAME}/${encodeURIComponent(
        repo.name
      )}/${branch}/${file}`
      try {
        const res = await fetchImpl(url, {
          headers: { Accept: "text/plain" },
          signal: AbortSignal.timeout(30000),
        })
        if (res.ok) return await res.text()
      } catch {
        // Try the next branch/file combination.
      }
    }
  }
  return ""
}

async function callAI({ env, prompt, fetchImpl }) {
  const baseUrl = (env.AI_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "")
  const res = await fetchImpl(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${env.AI_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.AI_MODEL || DEFAULT_MODEL,
      temperature: 0.7,
      max_tokens: 1200,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
    }),
    signal: AbortSignal.timeout(60000),
  })
  if (!res.ok) {
    // Include the provider's error body: 401/404/429 all need different fixes
    // and the status code alone does not say which model or key was rejected.
    let detail = ""
    try {
      detail = (await res.text()).replace(/\s+/g, " ").slice(0, 300)
    } catch {
      detail = ""
    }
    throw new Error(
      `AI request failed with status ${res.status}${detail ? `: ${detail}` : ""}`
    )
  }
  const data = await res.json()
  return data?.choices?.[0]?.message?.content ?? ""
}

function serialize(generated) {
  const sorted = Object.fromEntries(
    Object.keys(generated)
      .sort()
      .map((key) => [key, generated[key]])
  )
  return `${JSON.stringify(sorted, null, 2)}\n`
}

export async function run({
  args = [],
  env = {},
  cwd = process.cwd(),
  fetchImpl = fetch,
  readFile = fsReadFile,
  writeFile = fsWriteFile,
  log = console.log,
} = {}) {
  const options = parseArgs(args)
  const warnings = []

  // GitHub returns at most 100 repos per page. Walk every page so pruning can
  // never mistake a repo on page 2+ for a deleted one.
  const repos = []
  for (let page = 1; page <= 10; page += 1) {
    const reposRes = await fetchImpl(
      `${GITHUB_API}/users/${USERNAME}/repos?per_page=100&page=${page}`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          ...(env.GITHUB_TOKEN
            ? { Authorization: `Bearer ${env.GITHUB_TOKEN}` }
            : {}),
        },
      }
    )
    if (!reposRes.ok) {
      log(`GitHub repo list failed with status ${reposRes.status}`)
      return { exitCode: 1, changed: false, warnings }
    }
    const batch = await reposRes.json()
    if (!Array.isArray(batch)) {
      log("GitHub repo list returned an unexpected payload.")
      return { exitCode: 1, changed: false, warnings }
    }
    repos.push(...batch)
    if (batch.length < 100) break
  }

  const projectsFile = path.join(cwd, "src", "lib", "projects.ts")
  const generatedFile = path.join(cwd, "src", "lib", "generated-projects.json")

  const projectsSource = await readFile(projectsFile, "utf8")
  const manualKeys = manualKeysFrom(projectsSource)

  let generated = {}
  try {
    generated = JSON.parse(await readFile(generatedFile, "utf8"))
  } catch {
    generated = {}
  }

  // Attach README to every repo the planner may need to hash.
  const withReadme = []
  for (const repo of repos) {
    if (
      repo.fork ||
      repo.archived ||
      repo.private ||
      repo.name === "tlamt-portfolio" ||
      manualKeys.has(repo.name)
    ) {
      withReadme.push(repo)
      continue
    }
    const readme = await fetchReadme({ repo, fetchImpl })
    withReadme.push({ ...repo, readme })
  }

  const plan = planWork({
    repos: withReadme,
    manualKeys,
    generated,
    force: options.force,
    only: options.only,
  })
  warnings.push(...plan.warnings)

  log(
    `Repos: ${repos.length} | to generate: ${
      plan.toGenerate.length ? plan.toGenerate.map((r) => r.name).join(", ") : "none"
    } | to prune: ${plan.toPrune.length ? plan.toPrune.join(", ") : "none"}`
  )

  if (options.dryRun) {
    return { exitCode: 0, changed: false, warnings }
  }

  if (!env.AI_API_KEY) {
    log("AI_API_KEY is not set; refusing to run.")
    return { exitCode: 1, changed: false, warnings }
  }

  const next = { ...generated }
  for (const key of plan.toPrune) delete next[key]

  let failed = false
  for (const repo of plan.toGenerate) {
    const readme = repo.readme ?? ""
    if (!readme && !repo.description) {
      warnings.push(
        `${repo.name}: 冇 README 又冇 description，跳過（唔會出 card）。`
      )
      continue
    }

    let copy = null
    for (let attempt = 0; attempt < 2 && !copy; attempt += 1) {
      try {
        const prompt = buildPrompt({ repo, readme })
        const raw = await callAI({ env, prompt, fetchImpl })
        copy = parseGeneratedCopy(raw, { repoName: repo.name })
      } catch (error) {
        if (attempt === 1) {
          warnings.push(
            `${repo.name}: 生成失敗（${error.message}），跳過。`
          )
          failed = true
        }
      }
    }

    if (!copy) continue

    next[repo.name] = {
      ...copy,
      id: repo.name,
      tags: deriveTags(repo),
      featured: false,
      liveUrl: repo.homepage || null,
      auto: true,
      generatedAt: new Date().toISOString(),
      sourceHash: computeSourceHash({ ...repo, readme }),
    }
    log(`${repo.name}: generated`)
  }

  for (const warning of warnings) log(warning)

  const content = serialize(next)
  const previous = serialize(generated)
  let changed = false
  if (content !== previous) {
    await writeFile(generatedFile, content)
    changed = true
    log(`Wrote ${generatedFile}`)
  } else {
    log("No changes.")
  }

  return { exitCode: failed ? 1 : 0, changed, warnings }
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href

if (isMain) {
  const result = await run({
    args: process.argv.slice(2),
    env: process.env,
    cwd: process.cwd(),
  })
  process.exitCode = result.exitCode
}
