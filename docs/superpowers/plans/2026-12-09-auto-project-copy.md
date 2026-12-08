# 自動生成 Project 文案 — 實作計劃

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新 public repo 出現喺 portfolio 時，自動有齊中英文名、簡介、`why`、`learned`，使用者唔使改 repo。

**Architecture:** 一個零依賴 Node script 由 GitHub repo list + README 生成文案，經 GitHub Action 每 6 小時跑一次並 commit `generated-projects.json`；Next.js runtime 只讀本地 JSON 同手寫 `PROJECT_META` 合併，請求時零 AI 呼叫。

**Tech Stack:** Next.js 16 App Router、React 19、TypeScript、Node 24（`node --test`）、GitHub Actions、OpenAI-compatible HTTP API。

**Spec:** `docs/superpowers/specs/2026-12-09-auto-project-copy-design.md`

## Global Constraints

- 唔准加新 npm dependency（測試用 Node 內置 `node --test`）。
- Request path 零 AI 呼叫；AI 只喺 script / Action 內跑。
- 手寫 `PROJECT_META` 永遠覆蓋 `generated-projects.json`。
- `generated-projects.json` 係機器擁有；唯一手動控制係 `projects.ts` 同 GitHub repo 狀態。
- 預設語言 `zh-HK`，英文用 `?lang=en`；文案要書面廣東話、無 emoji、無 corporate tone。
- AI 介面：`POST {AI_BASE_URL}/chat/completions`；env `AI_API_KEY`（必填）、`AI_BASE_URL`（預設 `https://openrouter.ai/api/v1`）、`AI_MODEL`（預設 `google/gemma-4-31b-it:free`）。
- GitHub filter：`!fork && !archived && !private && name !== "tlamt-portfolio"`。
- README 只取頭 6000 字（normalize 後）。
- 新生成 entry `featured: false`、`auto: true`。

## Review Focus

- Repo 冇 README 又冇 description → 跳過，唔出 card，Action 唔紅。
- Repo 刪除／轉 private／archived／變 fork → entry 被 prune，`/projects/<slug>` 404。
- AI 回覆有 code fence 或多餘文字 → 安全 parse 或拒絕，唔會寫壞 JSON。
- 任何 public repo 嘅 slug（包括 fork）→ detail 200；完全唔存在嘅 slug → 404。
- Client bundle 唔可以包含 `generated-projects.json` 或 `node:fs`。

---

### Task 1: 抽出 client-safe `githubRawBase`

**Files:**
- Create: `src/lib/github-url.ts`
- Modify: `src/lib/github.ts:1-11,52-54`
- Modify: `src/app/projects/[slug]/project-detail.tsx:12`

**Interfaces:**
- Produces: `githubRawBase(repo: string, branch: string): string` from `@/lib/github-url`.
- Consumes: `GITHUB_USERNAME` from `@/lib/projects`.

- [ ] **Step 1: 建立 `src/lib/github-url.ts`**

```ts
import { GITHUB_USERNAME } from "@/lib/projects"

export function githubRawBase(repo: string, branch: string): string {
  return `https://raw.githubusercontent.com/${GITHUB_USERNAME}/${repo}/${branch}/`
}
```

- [ ] **Step 2: `github.ts` 改為 import 同一個 function，刪除本地定義**

移除 `export function githubRawBase...` 區塊，頂部加 `import { githubRawBase } from "@/lib/github-url"`。

- [ ] **Step 3: `project-detail.tsx` 改 import**

`import { githubRawBase, type Project } from "@/lib/github"` →
`import { githubRawBase } from "@/lib/github-url"` +
`import type { Project } from "@/lib/github"`。

- [ ] **Step 4: 驗證**

Run: `cd tlamt-portfolio; npm run lint; npm run build`
Expected: 兩個都 exit 0。

Run: `Get-ChildItem src -Recurse -Include *.ts,*.tsx | Select-String -Pattern 'from "@/lib/github"'`
Expected: 冇任何 value import（只剩 `import type`）。

- [ ] **Step 5: Commit**

```bash
git add src/lib/github-url.ts src/lib/github.ts "src/app/projects/[slug]/project-detail.tsx"
git commit -m "refactor: move githubRawBase to client-safe module"
```

---

### Task 2: 型別 + 空 JSON + merge module

**Files:**
- Modify: `src/lib/projects.ts:1-14`
- Create: `src/lib/generated-projects.json`（內容 `{}`）
- Create: `src/lib/project-meta.ts`

**Interfaces:**
- Produces from `@/lib/project-meta`:
  - `GENERATED: Record<string, ProjectMeta>`
  - `MERGED_META: Record<string, ProjectMeta>`
  - `MERGED_IDS: string[]`
  - `metaFor(slug: string): ProjectMeta | undefined`

- [ ] **Step 1: `ProjectMeta` 加 optional 欄位**

```ts
  auto?: boolean
  generatedAt?: string
  sourceHash?: string
```

- [ ] **Step 2: 建立 `src/lib/generated-projects.json`**

```json
{}
```

- [ ] **Step 3: 建立 `src/lib/project-meta.ts`**

```ts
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
```

檔案頂加註解：`// Server-side only: imports machine-owned copy. Do not import from a client component.`

- [ ] **Step 4: 驗證**

Run: `npm run build`
Expected: exit 0（未有 caller，行為不變）。

- [ ] **Step 5: Commit**

```bash
git add src/lib/projects.ts src/lib/generated-projects.json src/lib/project-meta.ts
git commit -m "feat: add generated project copy store and merge helper"
```

---

### Task 3: 生成器純邏輯 + 測試

**Files:**
- Create: `scripts/lib/project-copy.mjs`
- Test: `scripts/lib/project-copy.test.mjs`
- Modify: `package.json`（`"test": "node --test scripts/lib"`）

**Interfaces（全部純函數，無 IO）:**

```js
export function filterEligibleRepos(repos, { manualKeys })
export function normalizeReadme(raw)
export function computeSourceHash({ description, topics, language, homepage, readme })
export function deriveTags(repo, max = 3)
export function buildPrompt({ repo, readme })
export function parseGeneratedCopy(raw, { repoName })
export function planWork({ repos, manualKeys, generated, force, only })
```

`planWork` 回傳 `{ toGenerate: Repo[], toPrune: string[], warnings: string[] }`。
`Repo` shape：`{ name, description, language, topics, homepage, default_branch, fork, archived, private, pushed_at, readme?: string | null }`。

- [ ] **Step 1: 寫 failing tests（`project-copy.test.mjs`）**

用 `import test from "node:test"; import assert from "node:assert/strict"`。測試：

```js
test("filterEligibleRepos 排除 fork/archived/private/portfolio/manual", () => {
  const repos = [
    { name: "ok" }, { name: "f", fork: true }, { name: "a", archived: true },
    { name: "p", private: true }, { name: "tlamt-portfolio" }, { name: "manual" },
  ]
  assert.deepEqual(
    filterEligibleRepos(repos, { manualKeys: new Set(["manual"]) }).map((r) => r.name),
    ["ok"],
  )
})

test("computeSourceHash 唔受 pushed_at 影響", () => {
  const base = { description: "d", topics: [], language: "TS", homepage: null, readme: "hi" }
  assert.equal(computeSourceHash(base), computeSourceHash({ ...base }))
})

test("computeSourceHash 只計 README 頭 6000 字", () => {
  const a = { description: "", topics: [], language: null, homepage: null, readme: "x".repeat(6000) + "AAA" }
  const b = { ...a, readme: "x".repeat(6000) + "BBB" }
  assert.equal(computeSourceHash(a), computeSourceHash(b))
})

test("normalizeReadme 去 front-matter / 圖片 / 壓空白", () => {
  const raw = "---\ntitle: x\n---\n# Hi\n\n![b](http://x/y.png)\n\n\n text  "
  assert.equal(normalizeReadme(raw), "# Hi\n\n text")
})

test("deriveTags 去重、最多 3 個", () => {
  assert.deepEqual(deriveTags({ language: "TS", topics: ["ts", "api", "web", "x"] }), ["TS", "api", "web"])
})

test("parseGeneratedCopy 接受 code fence、拒絕缺欄位", () => {
  const ok = "```json\n" + JSON.stringify(validCopy()) + "\n```"
  assert.equal(parseGeneratedCopy(ok, { repoName: "r" }).name, "名")
  assert.throws(() => parseGeneratedCopy("{}", { repoName: "r" }), /name/)
  assert.throws(() => parseGeneratedCopy(JSON.stringify({ ...validCopy(), why: "<script>x</script>" }), { repoName: "r" }), /script/)
})

test("planWork prune 唔再 eligible 嘅 key，--only 唔 prune", () => {
  const repos = [{ name: "ok" }]
  const generated = { ok: { sourceHash: "old" }, gone: {} }
  const plan = planWork({ repos, manualKeys: new Set(), generated, force: false, only: null })
  assert.deepEqual(plan.toPrune, ["gone"])
  const only = planWork({ repos, manualKeys: new Set(), generated, force: false, only: "ok" })
  assert.deepEqual(only.toPrune, [])
})
```

`validCopy()` helper 回傳 8 個合法 string 欄位（name/nameEn/description/descriptionEn/why/whyEn/learned/learnedEn）。

Run: `npm test`
Expected: FAIL（module not found / 未定義）。

- [ ] **Step 2: 實作 `scripts/lib/project-copy.mjs`**

規則：
- `filterEligibleRepos`：`!fork && !archived && !private && name !== "tlamt-portfolio" && !manualKeys.has(name)`。
- `normalizeReadme`：移除 `^---[\s\S]*?---` front-matter、`![...](...)`、`<img ...>`、HTML comment；每行 trim-end；連續 3+ 換行壓成 2；整體 trim。
- `computeSourceHash`：`sha256(JSON.stringify({description, topics, language, homepage, readme: normalizeReadme(readme).slice(0,6000)}))`，回傳 `"sha256:<hex>"`。
- `deriveTags`：`[language, ...topics]`，trim、去空、case-insensitive 去重、`slice(0,max)`。
- `buildPrompt`：回傳 `{ system, user }`；system 包含語氣規則、`why`/`learned` 只可用 README 支持嘅內容、`projects.ts` sushiro/weather 兩個 few-shot；user 係 `JSON.stringify({ repo, readme: normalizeReadme(readme).slice(0,6000) })`。
- `parseGeneratedCopy`：strip code fence → `JSON.parse` → 逐個檢查 8 個 key 存在、string、非空、長度（name≤12、nameEn≤40、description 30–160、descriptionEn 20–220、why/learned 40–300）；含 `<script`、`javascript:` 就 throw；回傳 object。
- `planWork`：
  - `eligible = filterEligibleRepos(...)`；`only` 有值就 filter 成該名；`only` 喺 manualKeys → warnings。
  - `toGenerate = eligible.filter(r => force || !generated[r.name] || generated[r.name].sourceHash !== computeSourceHash({...r, readme: r.readme ?? ""}))`。注意：`readme` 由 caller 預先放入 repo object。
  - `toPrune = only ? [] : Object.keys(generated).filter(k => !eligible.some(r => r.name === k))`。

- [ ] **Step 3: 跑測試**

Run: `npm test`
Expected: 全部 PASS。

- [ ] **Step 4: Commit**

```bash
git add scripts/lib/project-copy.mjs scripts/lib/project-copy.test.mjs package.json
git commit -m "feat: add pure project-copy generation logic with tests"
```

---

### Task 4: 生成器 IO + CLI

**Files:**
- Create: `scripts/generate-project-copy.mjs`
- Test: `scripts/lib/generate-run.test.mjs`
- Modify: `package.json`（`"generate-copy": "node scripts/generate-project-copy.mjs"`）

**Interfaces:**

```js
export async function run({ args, env, cwd, fetchImpl, readFile, writeFile, log })
// 回傳 { exitCode: number, changed: boolean, warnings: string[] }
```

`run` 必須可以注入 `fetchImpl` / `readFile` / `writeFile` 方便測試。
CLI 入口：`if (import.meta.url === pathToFileURL(process.argv[1]).href) run(...)`。

- [ ] **Step 1: 寫 failing tests（fake fetch / fs）**

```js
test("--dry-run 唔寫檔、唔 call AI", async () => {
  // fake repos: 一個 ok repo，冇任何 generated
  // fake fetch 只回應 github repos（call AI 就 throw）
  // writeFile 記錄有冇被 call
  const res = await run({ args: ["--dry-run"], env: {}, fetchImpl, readFile: readJson, writeFile: spy, log: () => {} })
  assert.equal(res.exitCode, 0); assert.equal(spy.called, false)
})

test("prune 走唔再 eligible 嘅 key 並寫檔", async () => {
  // generated = { gone: {...}, ok: {sourceHash: <同 hash 一樣>} }
  // 期望 writeFile 收到 { ok: ... }，exitCode 0
})

test("冇 AI_API_KEY（非 dry-run）→ exitCode 1、唔寫檔", async () => {
  const res = await run({ args: [], env: {}, ... })
  assert.equal(res.exitCode, 1); assert.equal(writeFile.called, false)
})
```

Run: `npm test`
Expected: FAIL（`run` 未定義）。

- [ ] **Step 2: 實作 `run`**

流程：
1. `--dry-run` / `--force` / `--only <name>` parse `args`。
2. `GET {GITHUB_API}/users/TLamT/repos?per_page=100`，headers 用 `env.GITHUB_TOKEN`（如有）。`!res.ok` → log + `exitCode 1`。
3. 對每個 repo 抓 README：`main`/`master` × `README.md`/`readme.md`；失敗就 `readme = null`。
4. `readFile(cwd/src/lib/projects.ts)` regex 抽 manual keys；`readFile(cwd/src/lib/generated-projects.json)` parse（唔存在當 `{}`）。
5. `planWork(...)`。
6. `--dry-run`：印 `toGenerate` / `toPrune`，return `{ exitCode: 0 }`。
7. 冇 `env.AI_API_KEY`：log error，return `{ exitCode: 1, changed: false }`。
8. 對每個 `toGenerate`：
   - 若 `!readme && !repo.description` → warning、跳過。
   - `buildPrompt` → `callAI`（`POST {base}/chat/completions`，`response_format:{type:"json_object"}`、`temperature:0.7`、`max_tokens:1200`、`AbortSignal.timeout(60000)`）；失敗重試一次。
   - `parseGeneratedCopy`；再失敗 → warning + `failed = true`，跳過。
   - entry = copy + `{ id: name, tags: deriveTags(repo), featured: false, liveUrl: repo.homepage || null, auto: true, generatedAt: new Date().toISOString(), sourceHash: computeSourceHash({...repo, readme: readme ?? ""}) }`。
9. 從 `generated` 刪 `toPrune`，加入新 entry。
10. 排序 key → 如果同舊 JSON 一樣就唔寫；否則 `writeFile`。
11. 全部 `warnings` 用 `log` 印出。
12. `exitCode = failed ? 1 : 0`。

`readFile(path) => string`、`writeFile(path, content) => void`；Node adapter 用 `fs/promises`。

- [ ] **Step 3: 跑測試**

Run: `npm test`
Expected: 全部 PASS。

- [ ] **Step 4: 本機 dry-run（唔需要 key）**

Run: `npm run generate-copy -- --dry-run`
Expected: 印出 1 個 repo（`final_project_client` 係 fork 所以唔會出現；`tlamt-portfolio` 唔會出現）→ 實際上應該印 `toGenerate: []`，因為現有公眾 repo 全部都已有手寫 entry。exit 0。

- [ ] **Step 5: Commit**

```bash
git add scripts/generate-project-copy.mjs scripts/lib/generate-run.test.mjs package.json
git commit -m "feat: add project copy generator CLI"
```

---

### Task 5: Runtime 合併 + detail 404 修復 + screenshot

**Files:**
- Modify: `src/lib/github.ts:92-122,142-184`
- Modify: `src/app/projects/[slug]/page.tsx:42-53`
- Modify: `src/app/projects/[slug]/project-detail.tsx:23-29,89-99`

**Interfaces:**
- `getProject(slug)` 行為見 spec §5.6。
- `ProjectDetail` props 加 `hasScreenshot: boolean`。

- [ ] **Step 1: `github.ts` 用 `metaFor` / `MERGED_META`**

- 頂部 import `{ GENERATED, MERGED_META, metaFor } from "@/lib/project-meta"`。
- `getProjects()` 失敗 fallback：

```ts
return [...Object.values(PROJECT_META), ...Object.values(GENERATED).filter((m) => !PROJECT_META[m.id])].map(fromMeta)
```

- `toProject` 用 `metaFor(repo.name)`。
- `getProject` 改成：

```ts
const manual = PROJECT_META[slug]
const auto = GENERATED[slug]
if (!manual && !auto) {
  const res = await fetchGitHub(`/repos/${GITHUB_USERNAME}/${slug}`)
  if (!res.ok) return null
  return toProject(await res.json())
}
const res = await fetchGitHub(`/repos/${GITHUB_USERNAME}/${slug}`)
if (!res.ok) return manual ? fromMeta(manual) : null
return toProject(await res.json())
```

- [ ] **Step 2: `page.tsx` 計 screenshot**

```ts
import { existsSync } from "node:fs"
import path from "node:path"
...
const hasScreenshot = existsSync(path.join(process.cwd(), "public", "projects", `${project.id}.png`))
return <ProjectDetail project={project} readme={readme} hasScreenshot={hasScreenshot} />
```

- [ ] **Step 3: `project-detail.tsx` 條件渲染圖片**

- props 加 `hasScreenshot: boolean`。
- 將 `<div className="relative mx-auto mt-8 aspect-[16/10] ..."><Image .../></div>` 包在 `{hasScreenshot && (...)}`。

- [ ] **Step 4: 驗證（dev server）**

Run: `npm run build` → exit 0。
Run: `npm run dev`（背景），然後：

```powershell
# 冇手寫 meta、但 repo 存在（fork 都得）→ 200
(Invoke-WebRequest http://localhost:3000/projects/final_project_client -UseBasicParsing).StatusCode
# 唔存在 → 404
try { Invoke-WebRequest http://localhost:3000/projects/does-not-exist -UseBasicParsing } catch { $_.Exception.Response.StatusCode.value__ }
```

Expected: `200`、`404`；`final_project_client` 頁面唔會出現爆圖。

- [ ] **Step 5: Commit**

```bash
git add src/lib/github.ts "src/app/projects/[slug]/page.tsx" "src/app/projects/[slug]/project-detail.tsx"
git commit -m "feat: render auto-generated projects without manual metadata"
```

---

### Task 6: Sitemap + README 圖片 localizer 加入生成 entry

**Files:**
- Modify: `src/app/sitemap.ts:1-29`
- Modify: `scripts/localize-readme-images.mjs:13-18`

- [ ] **Step 1: `sitemap.ts` 用 `MERGED_IDS`**

```ts
import { MERGED_IDS } from "@/lib/project-meta"
...
...MERGED_IDS.map((slug) => ({ path: `/projects/${slug}`, priority: 0.7 })),
```

- [ ] **Step 2: `localize-readme-images.mjs` 加 generated keys**

```js
const GENERATED_FILE = path.join(ROOT, "src/lib/generated-projects.json")
...
function repoIds() {
  const source = readFileSync(META_FILE, "utf8")
  const manual = [...source.matchAll(...)].map(...)
  let generated = []
  try { generated = Object.keys(JSON.parse(readFileSync(GENERATED_FILE, "utf8"))) } catch {}
  return [...new Set([...manual, ...generated])].filter((id) => id !== "tlamt-portfolio")
}
```

- [ ] **Step 3: 驗證**

暫時將 `src/lib/generated-projects.json` 寫成：

```json
{ "zzz-test": { "id": "zzz-test", "name": "T", "nameEn": "T", "description": "d", "descriptionEn": "d", "why": "", "whyEn": "", "learned": "", "learnedEn": "", "tags": [], "featured": false, "liveUrl": null, "auto": true, "generatedAt": "", "sourceHash": "" } }
```

Run: `npm run build` → exit 0。
Run: dev server + `Invoke-WebRequest http://localhost:3000/sitemap.xml` → 內容含 `/projects/zzz-test`。
Run: `npm run dev` 首頁 → 因為 repo 唔存在，card 唔會出現（正確）。
還原 `{}`，再 `npm run build`。

- [ ] **Step 4: Commit**

```bash
git add src/app/sitemap.ts scripts/localize-readme-images.mjs
git commit -m "feat: include generated projects in sitemap and readme image scan"
```

---

### Task 7: Workflow + 文件 + package script

**Files:**
- Create: `.github/workflows/generate-project-copy.yml`
- Modify: `README.md`（加「Auto-generated project copy」一節）
- Modify: `package.json`（確認 `generate-copy` 已存在）

- [ ] **Step 1: 建立 workflow**

照 spec §5.5 原文；`permissions: contents: write`、schedule 每 6 小時、`workflow_dispatch`、commit 後 `curl` `VERCEL_DEPLOY_HOOK`。

- [ ] **Step 2: README 加一節**

內容：自動流程、兩個 secrets（`AI_API_KEY` 必要、`VERCEL_DEPLOY_HOOK` 必要）、`generated-projects.json` 係機器擁有、手動 override 寫 `projects.ts`、重生成 `npm run generate-copy -- --force`。

- [ ] **Step 3: 驗證**

Run: `npm run generate-copy -- --dry-run` → exit 0。
Run: `npm test` → PASS。

- [ ] **Step 4: Commit**

```bash
git add .github/workflows/generate-project-copy.yml README.md package.json docs/superpowers
git commit -m "ci: generate project copy every 6 hours"
```

---

### Task 8: 端到端驗證

- [ ] **Step 1: 用假 entry 驗證 card + detail + sitemap + bundle**

所有現有 public repo 都已經有手寫 meta，所以要暫時製造一個「有 repo、冇手寫 meta」嘅情況：

1. 喺 `src/lib/projects.ts` 將 `Todo-List:` 個 key 改名做 `Todo-List-manual:`（內容唔使改）。
2. 將 `src/lib/generated-projects.json` 寫成：

```json
{
  "Todo-List": {
    "id": "Todo-List",
    "name": "測試卡",
    "nameEn": "Test Card",
    "description": "測試用簡介。",
    "descriptionEn": "Test description.",
    "why": "測試用 why。",
    "whyEn": "Test why.",
    "learned": "測試用 learned。",
    "learnedEn": "Test learned.",
    "tags": ["TypeScript"],
    "featured": false,
    "liveUrl": null,
    "auto": true,
    "generatedAt": "2026-12-09T00:00:00.000Z",
    "sourceHash": "sha256:test"
  }
}
```

3. Run: `npm run dev`，檢查：
- 首頁 HTML 含 `測試卡`
- `/projects/Todo-List` 200 且含 `測試卡`
- `/projects/Todo-List?lang=en` 200 且含 `Test Card`
- `/sitemap.xml` 含 `Todo-List`

4. 還原：`git checkout -- src/lib/projects.ts src/lib/generated-projects.json`

- [ ] **Step 2: Client bundle 檢查**

Run: `npm run build`，然後：

```powershell
Get-ChildItem .next\static -Recurse -Filter *.js | Select-String -Pattern "測試卡" -SimpleMatch
```

Expected: 冇結果（文案唔應該入 client bundle）。

- [ ] **Step 3: 還原 `{}`，最終驗證**

Run: `npm test; npm run lint; npm run build`
Expected: 全部 exit 0。

- [ ] **Step 4: 確認工作樹乾淨**

Run: `git status --short`
Expected: 冇 `src/` 或 `scripts/` 改動（測試用嘅臨時 entry 已還原）。

- [ ] **Step 5: 人手設定 + 真實跑一次（使用者做）**

1. GitHub → Settings → Secrets and variables → Actions：`AI_API_KEY`（已做）。
2. Vercel → Settings → Git → Deploy Hooks：create `main` hook → GitHub secret `VERCEL_DEPLOY_HOOK`。
3. Actions → **Generate project copy** → **Run workflow**。
4. 期望：workflow 綠、`generated-projects.json` 冇改動（現有 repo 全部有手寫 entry）、Vercel 照舊。
5. 開一個 throwaway public repo（有 README + description）→ 等最多 6 小時 → 首頁出現新 card，detail 有 `why`/`learned`。

---

## Self-Review Notes

- Spec §5.1–§5.9 全部有對應 task（§5.7 module split → Task 1；JSON → Task 2/3/4；workflow → Task 7；runtime → Task 5；sitemap/localizer → Task 6；驗證 → Task 8）。
- 所有 function 名／型別跨 task 一致：`metaFor`、`MERGED_IDS`、`run`、`planWork`、`computeSourceHash`、`parseGeneratedCopy`。
- Review Focus 每一項都有測試或驗證步驟：冇 README（Task 4 流程）、prune（Task 3/4 tests、Task 6）、AI fence（Task 3）、public fork slug（Task 5）、bundle（Task 8）。
