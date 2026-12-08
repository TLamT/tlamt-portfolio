import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import fs from "node:fs/promises"
import path from "node:path"

const ROOT = process.cwd()
const META_FILE = path.join(ROOT, "src/lib/projects.ts")
const GENERATED_FILE = path.join(ROOT, "src/lib/generated-projects.json")
const OUT_DIR = path.join(ROOT, "public/projects/readme")
const MAP_FILE = path.join(ROOT, "src/lib/readme-assets.json")
const USERNAME = "TLamT"
const MAX_BYTES = 2 * 1024 * 1024

function repoIds() {
  const source = readFileSync(META_FILE, "utf8")
  const manual = [...source.matchAll(/^  (?:"([^"]+)"|([A-Za-z0-9_-]+)):\s*\{/gm)].map(
    (m) => m[1] ?? m[2]
  )
  let generated = []
  try {
    generated = Object.keys(JSON.parse(readFileSync(GENERATED_FILE, "utf8")))
  } catch {
    // No generated copy yet.
  }
  return [...new Set([...manual, ...generated])].filter(
    (id) => id !== "tlamt-portfolio"
  )
}

function imageUrls(markdown) {
  const urls = new Set()
  const markdownImages = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g
  const htmlImages = /<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi

  for (const match of markdown.matchAll(markdownImages)) urls.add(match[1])
  for (const match of markdown.matchAll(htmlImages)) urls.add(match[1])
  return [...urls]
}

function absoluteUrl(value, base) {
  if (!value || /^(#|data:|javascript:|mailto:)/i.test(value)) return null
  if (/^https?:\/\//i.test(value)) return value
  try {
    return new URL(value.replace(/^\.?\//, ""), base).toString()
  } catch {
    return null
  }
}

function extensionFor(url, contentType) {
  const byType = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/svg+xml": ".svg",
  }
  if (byType[contentType]) return byType[contentType]
  const ext = path.extname(new URL(url).pathname).toLowerCase()
  return [".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"].includes(ext) ? ext : ""
}

async function loadReadme(repo) {
  for (const branch of ["main", "master"]) {
    for (const name of ["README.md", "readme.md"]) {
      const url = `https://raw.githubusercontent.com/${USERNAME}/${repo}/${branch}/${name}`
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) })
      if (res.ok) return { text: await res.text(), base: `https://raw.githubusercontent.com/${USERNAME}/${repo}/${branch}/` }
    }
  }
  return null
}

async function download(url, repoDir) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    headers: { "User-Agent": "tlamt-portfolio-asset-localizer" },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)

  const length = Number(res.headers.get("content-length") ?? 0)
  if (length > MAX_BYTES) throw new Error(`too large (${length} bytes)`)

  const contentType = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase()
  if (!contentType.startsWith("image/")) throw new Error(`not an image (${contentType || "unknown"})`)

  const ext = extensionFor(url, contentType)
  const hash = createHash("sha256").update(url).digest("hex").slice(0, 12)
  const filename = `${hash}${ext}`
  await fs.writeFile(path.join(repoDir, filename), Buffer.from(await res.arrayBuffer()))
  return `/projects/readme/${path.basename(repoDir)}/${filename}`
}

const mapping = {}
const referenced = new Set()
const failures = []

for (const repo of repoIds()) {
  const readme = await loadReadme(repo)
  if (!readme) {
    failures.push(`${repo}: README not found`)
    continue
  }

  const repoDir = path.join(OUT_DIR, repo)
  await fs.mkdir(repoDir, { recursive: true })

  const urls = imageUrls(readme.text)
    .map((url) => absoluteUrl(url, readme.base))
    .filter(Boolean)

  for (const url of urls) {
    try {
      const local = await download(url, repoDir)
      mapping[url] = local
      referenced.add(local)
    } catch (error) {
      failures.push(`${repo}: ${url} — ${error instanceof Error ? error.message : String(error)}`)
    }
  }

  for (const file of await fs.readdir(repoDir)) {
    const local = `/projects/readme/${repo}/${file}`
    if (!referenced.has(local)) await fs.unlink(path.join(repoDir, file))
  }
}

const sorted = Object.fromEntries(Object.entries(mapping).sort(([a], [b]) => b.length - a.length))
await fs.mkdir(path.dirname(MAP_FILE), { recursive: true })
await fs.writeFile(MAP_FILE, `${JSON.stringify(sorted, null, 2)}\n`)

console.log(`Localized ${Object.keys(sorted).length} README images across ${repoIds().length} repos.`)
if (failures.length) {
  console.log("Skipped:")
  for (const failure of failures) console.log(`  - ${failure}`)
}
