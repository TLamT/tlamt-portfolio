import { createHash } from "node:crypto"

const PORTFOLIO_REPO = "tlamt-portfolio"
const README_LIMIT = 6000

const COPY_KEYS = [
  "name",
  "nameEn",
  "description",
  "descriptionEn",
  "why",
  "whyEn",
  "learned",
  "learnedEn",
]

const LENGTH_LIMITS = {
  name: [1, 12],
  nameEn: [1, 40],
  description: [30, 160],
  descriptionEn: [20, 220],
  why: [40, 300],
  whyEn: [40, 540],
  learned: [40, 300],
  learnedEn: [40, 540],
}

const FORBIDDEN = /<script|javascript:/i
const MARKDOWN_LINK = /\[[^\]]*\]\(([^)]*)\)/g

export function filterEligibleRepos(repos, { manualKeys = new Set() } = {}) {
  return repos.filter(
    (repo) =>
      !repo.fork &&
      !repo.archived &&
      !repo.private &&
      repo.name !== PORTFOLIO_REPO &&
      !manualKeys.has(repo.name)
  )
}

export function normalizeReadme(raw) {
  return String(raw ?? "")
    .replace(/^\uFEFF?\s*---\r?\n[\s\S]*?\r?\n---\r?\n?/, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/<img\b[^>]*>/gi, "")
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+$/, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

export function computeSourceHash({
  description = null,
  topics = [],
  language = null,
  homepage = null,
  readme = "",
} = {}) {
  const payload = {
    description: description ?? "",
    topics: Array.isArray(topics) ? [...topics].sort() : [],
    language: language ?? null,
    homepage: homepage ?? null,
    readme: normalizeReadme(readme).slice(0, README_LIMIT),
  }
  return `sha256:${createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex")}`
}

export function deriveTags(repo, max = 3) {
  const candidates = [repo?.language, ...(repo?.topics ?? [])]
  const seen = new Set()
  const tags = []
  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue
    const value = candidate.trim()
    if (!value) continue
    const key = value.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    tags.push(value)
    if (tags.length === max) break
  }
  return tags
}

export function buildPrompt({ repo, readme }) {
  const system = [
    "你係一個幫香港開發者寫 portfolio 專案文案嘅寫手。",
    "輸出必須係一個 JSON object，只有以下 8 個 string 欄位：",
    "name, nameEn, description, descriptionEn, why, whyEn, learned, learnedEn。",
    "",
    "語氣規則：",
    "- 中文用書面廣東話（zh-HK），自然、直接、第一人稱，唔好扮 corporate。",
    "- 英文自然口語，同樣唔好 corporate tone。",
    "- 全部欄位都唔准用 emoji。",
    "- name 係專案中文名（最多 12 字）；nameEn 係英文名（最多 40 字）。",
    "- description 30–160 字，一句講清楚個 project 做乜。",
    "- descriptionEn 20–220 字。",
    "- why：40–300 字，點解整呢個 project。只可以用 README 同 repo metadata 支持嘅內容，唔准推測。",
    "- learned：40–300 字，具體講返學到啲乜。",
    "- 如果冇 README，只可以用 repo description、language 同 topics，唔准推測功能。",
    "- 唔准輸出 <script>、javascript: 或任何 HTML。",
    "- 只輸出 JSON，唔好加 code fence、解釋或者開場白。",
    "",
    "範例（壽司郎排隊）：",
    JSON.stringify({
      name: "壽司郎排隊",
      nameEn: "Sushiro Queue Watch",
      description:
        "實時追蹤全港壽司郎分店嘅叫號同等候時間，仲內置地圖同電話，等人排隊都可以排得精明啲。",
      descriptionEn:
        "Real-time queue numbers and wait times for every Sushiro branch in Hong Kong, with maps and phone numbers built in.",
      why: "自己想食壽司，但唔想喺門口呆等。與其一直碌手機，不如將各分店叫號同等候時間整理成一個頁，出門前睇一眼就知邊間快。",
      whyEn:
        "I wanted sushi, but not the standing-around. Instead of refreshing my phone at the door, I put each branch's queue number and wait time on one page so I could pick before leaving.",
      learned:
        "學識咗點樣處理即時數據同快取：資料要夠新，但唔可以每次都打爆來源網站。亦練習咗將唔穩定嘅外部 API 包成穩定嘅介面。",
      learnedEn:
        "I learned how to handle live data and caching: fresh enough to be useful, but not hammering the source. I also practised wrapping an unreliable external API behind a stable interface.",
    }),
    "",
    "範例（天氣）：",
    JSON.stringify({
      name: "天氣報到",
      nameEn: "Weather Check",
      description:
        "一眼睇晒今日同未來幾日天氣，仲有雷達圖，出街前開一開就知點著衫、使唔使帶遮。",
      descriptionEn:
        "Today and the next few days at a glance, with a radar map, so you know what to wear and whether to bring an umbrella.",
      why: "每日出門口前都要開幾個 app 先知道天氣，索性整合成一個睇得明嘅頁面，減少重複嘅動作。",
      whyEn:
        "I was opening several apps every morning just to check the weather, so I merged it into one readable page and cut out the repeated steps.",
      learned:
        "練習咗將多個天氣資料來源整合同對齊時間軸，亦學識點樣用簡潔嘅視覺層級令資訊一眼睇完。",
      learnedEn:
        "I practised merging several weather sources onto one timeline, and learned how a simple visual hierarchy makes information readable at a glance.",
    }),
  ].join("\n")

  return {
    system,
    user: JSON.stringify({
      repo,
      readme: normalizeReadme(readme ?? "").slice(0, README_LIMIT),
    }),
  }
}

export function parseGeneratedCopy(raw, { repoName } = {}) {
  const stripped = String(raw ?? "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim()

  let parsed
  try {
    parsed = JSON.parse(stripped)
  } catch {
    throw new Error(
      `AI response for ${repoName ?? "repo"} was not valid JSON`
    )
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Generated copy for ${repoName ?? "repo"} must be an object`)
  }

  for (const key of COPY_KEYS) {
    const value = parsed[key]
    if (typeof value !== "string" || !value.trim()) {
      throw new Error(`missing or invalid field: ${key}`)
    }
    if (FORBIDDEN.test(value)) {
      throw new Error(`generated field ${key} contains forbidden script/HTML`)
    }
    for (const match of value.matchAll(MARKDOWN_LINK)) {
      if (!/^https?:\/\//i.test(match[1].trim())) {
        throw new Error(
          `generated field ${key} contains a markdown link that is not an http(s) URL`
        )
      }
    }
    const [min, max] = LENGTH_LIMITS[key]
    const length = [...value.trim()].length
    if (length < min || length > max) {
      throw new Error(
        `generated field ${key} has length ${length}, expected ${min}-${max}`
      )
    }
  }

  return Object.fromEntries(
    COPY_KEYS.map((key) => [key, parsed[key].trim()])
  )
}

export function planWork({
  repos,
  manualKeys = new Set(),
  generated = {},
  force = false,
  only = null,
}) {
  const warnings = []

  if (only && manualKeys.has(only)) {
    warnings.push(
      `--only ${only} 係手寫 entry，會跳過（手寫 entry 永遠優先）。`
    )
    return { toGenerate: [], toPrune: [], warnings }
  }

  let eligible = filterEligibleRepos(repos, { manualKeys })
  if (only) {
    eligible = eligible.filter((repo) => repo.name === only)
    if (eligible.length === 0) {
      warnings.push(`--only ${only} 搵唔到可生成嘅 repo。`)
    }
  }

  const toGenerate = eligible.filter((repo) => {
    if (force) return true
    const previous = generated[repo.name]
    if (!previous) return true
    return (
      previous.sourceHash !==
      computeSourceHash({ ...repo, readme: repo.readme ?? "" })
    )
  })

  const toPrune = only
    ? []
    : Object.keys(generated).filter(
        (key) => !eligible.some((repo) => repo.name === key)
      )

  return { toGenerate, toPrune, warnings }
}
