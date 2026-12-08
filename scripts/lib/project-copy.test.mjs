import test from "node:test"
import assert from "node:assert/strict"

import {
  buildPrompt,
  computeSourceHash,
  deriveTags,
  filterEligibleRepos,
  normalizeReadme,
  parseGeneratedCopy,
  planWork,
} from "./project-copy.mjs"

function validCopy() {
  return {
    name: "測試名",
    nameEn: "Test Name",
    description:
      "一句廣東話簡介，講清楚個 project 做乜，語氣要自然，唔好扮 corporate tone。",
    descriptionEn: "A one-line English description of what the project does.",
    why: "點解會整呢個 project，用第一人稱講返個真實原因，同埋當時遇到嘅問題同動機。",
    whyEn: "Why I built this project, in the first person, with the real motivation.",
    learned:
      "整呢個 project 學到啲乜，具體講返技術上嘅得著，包括資料結構同錯誤處理。",
    learnedEn: "What I learned while building it, with specific technical takeaways.",
  }
}

test("filterEligibleRepos 排除 fork/archived/private/portfolio/manual", () => {
  const repos = [
    { name: "ok" },
    { name: "f", fork: true },
    { name: "a", archived: true },
    { name: "p", private: true },
    { name: "tlamt-portfolio" },
    { name: "manual" },
  ]
  assert.deepEqual(
    filterEligibleRepos(repos, { manualKeys: new Set(["manual"]) }).map(
      (r) => r.name
    ),
    ["ok"]
  )
})

test("computeSourceHash 唔受 pushed_at 影響", () => {
  const base = {
    description: "d",
    topics: [],
    language: "TS",
    homepage: null,
    readme: "hi",
  }
  assert.equal(
    computeSourceHash({ ...base, pushed_at: "2026-01-01T00:00:00Z" }),
    computeSourceHash({ ...base, pushed_at: "2026-12-01T00:00:00Z" })
  )
})

test("computeSourceHash 會因 description 改變", () => {
  const base = {
    description: "d",
    topics: [],
    language: "TS",
    homepage: null,
    readme: "hi",
  }
  assert.notEqual(
    computeSourceHash(base),
    computeSourceHash({ ...base, description: "other" })
  )
})

test("computeSourceHash 只計 README 頭 6000 字", () => {
  const a = {
    description: "",
    topics: [],
    language: null,
    homepage: null,
    readme: "x".repeat(6000) + "AAA",
  }
  const b = { ...a, readme: "x".repeat(6000) + "BBB" }
  assert.equal(computeSourceHash(a), computeSourceHash(b))
})

test("normalizeReadme 去 front-matter / 圖片 / 壓空白", () => {
  const raw =
    "---\ntitle: x\n---\n# Hi\n\n![b](http://x/y.png)\n\n\n text  "
  assert.equal(normalizeReadme(raw), "# Hi\n\n text")
})

test("deriveTags 去重、最多 3 個", () => {
  assert.deepEqual(
    deriveTags({ language: "TS", topics: ["ts", "api", "web", "x"] }),
    ["TS", "api", "web"]
  )
})

test("parseGeneratedCopy 接受 code fence、拒絕缺欄位", () => {
  const ok = "```json\n" + JSON.stringify(validCopy()) + "\n```"
  assert.equal(parseGeneratedCopy(ok, { repoName: "r" }).name, "測試名")
  assert.throws(() => parseGeneratedCopy("{}", { repoName: "r" }), /name/)
  assert.throws(
    () =>
      parseGeneratedCopy(
        JSON.stringify({ ...validCopy(), why: "<script>x</script>" }),
        { repoName: "r" }
      ),
    /script/
  )
})

test("parseGeneratedCopy 拒絕唔係 JSON 嘅回覆", () => {
  assert.throws(
    () => parseGeneratedCopy("Sure! Here is your copy.", { repoName: "r" }),
    /JSON/i
  )
})

test("parseGeneratedCopy 只准 http(s) markdown link", () => {
  const allowed = {
    ...validCopy(),
    learned: `${validCopy().learned} [參考](https://example.com)`,
  }
  assert.doesNotThrow(() =>
    parseGeneratedCopy(JSON.stringify(allowed), { repoName: "r" })
  )

  const relative = {
    ...validCopy(),
    learned: `${validCopy().learned} [參考](./local-file)`,
  }
  assert.throws(
    () => parseGeneratedCopy(JSON.stringify(relative), { repoName: "r" }),
    /markdown link/
  )
})

test("parseGeneratedCopy 英文 why/learned 上限放寬 1.8 倍", () => {
  const long = {
    ...validCopy(),
    whyEn: "a".repeat(400),
    learnedEn: "b".repeat(540),
  }
  assert.doesNotThrow(() =>
    parseGeneratedCopy(JSON.stringify(long), { repoName: "r" })
  )

  const tooLong = { ...validCopy(), whyEn: "a".repeat(541) }
  assert.throws(
    () => parseGeneratedCopy(JSON.stringify(tooLong), { repoName: "r" }),
    /whyEn/
  )
})

test("buildPrompt 講明冇 README 唔准推測", () => {
  const prompt = buildPrompt({
    repo: { name: "r", description: "desc" },
    readme: "",
  })
  assert.match(prompt.system, /README/)
  assert.match(prompt.system, /唔准推測/)
  assert.equal(JSON.parse(prompt.user).repo.name, "r")
})

test("planWork prune 唔再 eligible 嘅 key，--only 唔 prune", () => {
  const repos = [{ name: "ok", readme: "" }]
  const generated = { ok: { sourceHash: "old" }, gone: {} }
  const plan = planWork({
    repos,
    manualKeys: new Set(),
    generated,
    force: false,
    only: null,
  })
  assert.deepEqual(plan.toPrune, ["gone"])
  assert.deepEqual(plan.toGenerate.map((r) => r.name), ["ok"])

  const only = planWork({
    repos,
    manualKeys: new Set(),
    generated,
    force: false,
    only: "ok",
  })
  assert.deepEqual(only.toPrune, [])
})

test("planWork 跳過 sourceHash 冇變嘅 repo，force 會重新生成", () => {
  const repo = {
    name: "ok",
    description: "d",
    topics: [],
    language: null,
    homepage: null,
    readme: "hi",
  }
  const hash = computeSourceHash(repo)
  const generated = { ok: { sourceHash: hash } }

  const plan = planWork({
    repos: [repo],
    manualKeys: new Set(),
    generated,
    force: false,
    only: null,
  })
  assert.deepEqual(plan.toGenerate, [])

  const forced = planWork({
    repos: [repo],
    manualKeys: new Set(),
    generated,
    force: true,
    only: null,
  })
  assert.deepEqual(forced.toGenerate.map((r) => r.name), ["ok"])
})

test("planWork 對 --only 指去手寫 entry 出 warning 並跳過", () => {
  const plan = planWork({
    repos: [{ name: "Travel" }],
    manualKeys: new Set(["Travel"]),
    generated: {},
    force: false,
    only: "Travel",
  })
  assert.deepEqual(plan.toGenerate, [])
  assert.equal(plan.warnings.length, 1)
  assert.match(plan.warnings[0], /Travel/)
})
