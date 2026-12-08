# 自動生成新 project 文案 — 設計文件

日期：2026-12-09
狀態：待批准（未開始實作）

## 1. Intent（點解要做）

而家每加一個新 project，都要人手開 `src/lib/projects.ts` 加 entry：
中文名、英文名、中英簡介、`why`（點解整）、`learned`（學到啲乜）。
唔加就會出現兩個問題：

1. 首頁 card 只會出英文 repo 名 + GitHub description，語氣唔夾。
2. Detail page **一定 404**，因為 `getProject()` 要求 `PROJECT_META[slug]` 存在。

目標：push 一個新 public repo 之後，portfolio 自己識得寫齊中英文文案，
包括 card 一句同 detail page 嘅 `why` / `learned`，使用者完全唔使開呢個 repo。

## 2. Goals / Non-goals / Anti-goals

**Goals**

- 新 public、非 fork、非 archived repo 自動出現喺首頁，有中英文名同簡介。
- Detail page 自動有 `why` / `learned`（中英），冇 meta 都唔會 404。
- 全部自動文案寫入 git，可 review、可 revert、可手動覆蓋。
- 網站請求路徑**零 AI 呼叫**，維持靜態速度。
- 現有 7 個手寫 entry 行為不變，手寫永遠優先。

**Non-goals**

- 唔做自動截圖（screenshot）。
- 唔做自動 social post、唔改 Vercel 以外的 deploy 流程。
- 唔將 AI key 放落 client bundle。
- 唔自動改 README 或其他 repo。

**Anti-goals（做到都算失敗）**

- 令首頁或 detail page 變慢（runtime AI call）。
- AI 作出 README 冇講過嘅功能或個人經歷，而使用者無從得知。
- Bot commit 洗版（每次跑都亂改 formatting）。
- 現有手寫文案被自動覆蓋。

## 3. Constraints

- Next.js 16 App Router、React 19、Vercel。
- 現有 ISR：`revalidate = 3600`，`fetch` 用 `next.revalidate` + tag `github`。
- 現有 `github.ts` **已經**入咗 client bundle：`project-detail.tsx` import 咗
  `githubRawBase`（一個 value，唔係 type）。如果喺 `github.ts` import 生成文案 JSON，
  全部文案會送去瀏覽器。所以要將 `githubRawBase` 抽出一個 client-safe module，
  令 `github.ts` 保持 server-only（見 §5.7）。
- GitHub Models 已於 2026-07-30 全面退役，**唔可以用**。
- 無現成 AI SDK dependency，亦唔想加（零依賴傾向，用 `fetch` 就夠）。
- GitHub API 未認證上限 60/hr；Actions 內用 `GITHUB_TOKEN` 有 5,000/hr。

## 4. Approaches（三選一，已揀 B）

| | A. Runtime 即時生成 | **B. GitHub Action 生成 + bot commit** | C. 混合 |
|---|---|---|---|
| 生成時機 | 訪客請求時 | 排程（每 6 小時）＋手動 | card 即時抽、detail 排程 |
| 首訪延遲 | 3–10 秒 | 無 | card 無、detail 有 fallback |
| 成本 | 每次 revalidate 都可能 call | 每個新／改動 repo 一次 | 最少 |
| 文案去邊 | Vercel data cache（deploy 清） | `generated-projects.json`（git） | 兩處 |
| Review / revert | 睇唔到 | git diff / revert | 一半 |
| 語氣一致 | 好 | 好（few-shot） | 差 |

**揀 B 嘅原因**：`why` / `learned` 係第一人稱個人內容，一定要睇得到 AI 寫咗乜；
B 令網站保持靜態、成本可預測、出事可以 revert。A 嘅唯一優勢（即時）用
3–10 秒首訪延遲換，唔抵。C 多一套邏輯，語氣又會唔一致。

## 5. 設計

### 5.1 資料流

```
GitHub repo（新 public repo）
        │
        ▼
[GitHub Action: 每 6 小時 / 手動]
  1. GET /users/TLamT/repos?per_page=100      (GITHUB_TOKEN)
  2. filter: !fork && !archived && !private && name !== "tlamt-portfolio"
  3. 減去 src/lib/projects.ts 已有的 key（手寫優先）
  4. 對每個未生成 / sourceHash 變咗嘅 repo：
       - 抓 README（main/master, README.md/readme.md），截 6000 字
       - call AI（OpenAI-compatible）生成 8 段文案
       - validate，失敗重試 1 次
  5. 寫入 src/lib/generated-projects.json（只有改動才 commit）
  6. git commit + push  →  Vercel Deploy Hook（必要）
        │
        ▼
[Next.js runtime]
  mergedMeta = { ...GENERATED, ...PROJECT_META }   // 手寫覆蓋自動
  getProjects() / getProject() / sitemap 全部用 mergedMeta
```

### 5.2 新檔案：`src/lib/generated-projects.json`

```jsonc
{
  "my-new-repo": {
    "id": "my-new-repo",
    "name": "中文名（唔超過 12 字）",
    "nameEn": "English Name",
    "description": "一句廣東話簡介，60–90 字。",
    "descriptionEn": "One English sentence, 1–2 lines.",
    "why": "第一人稱，點解整，80–200 字。",
    "whyEn": "...",
    "learned": "第一人稱，學到啲乜，80–200 字。",
    "learnedEn": "...",
    "tags": ["TypeScript", "API"],
    "featured": false,
    "liveUrl": "https://...",          // 冇就 null
    "auto": true,
    "generatedAt": "2026-12-09T12:00:00.000Z",
    "sourceHash": "sha256:..."          // repo meta + README 嘅 hash
  }
}
```

- `tags` **由程式決定**：`repo.language` + 頭 2–3 個 GitHub topics，去重；唔交畀 AI 作。
- `featured` 預設 `false`（新 project 會排在 featured 之後，但仍然出現喺 grid）。
- `liveUrl` 用 `repo.homepage`。
- `auto: true` 令 UI／維護者知道係自動生成。
- 檔案入 git，`JSON.stringify(..., null, 2) + "\n"`，key 排序，避免無謂 diff。
- **呢個檔案係機器擁有（machine-owned）**：唔好手改單一 entry，下次 `sourceHash`
  一變就會被覆蓋。想永久改文案 → 喺 `projects.ts` 加手寫 entry（永遠優先）。
  想個 project 消失 → 將 GitHub repo 轉 private 或 archive（下一個排程會自動 prune）。

### 5.3 生成 script：`scripts/generate-project-copy.mjs`

Node 22、零新 dependency，重用 `localize-readme-images.mjs` 嘅 fetch 風格。

CLI：

```
node scripts/generate-project-copy.mjs            # 正常：只補未生成 / hash 變咗
node scripts/generate-project-copy.mjs --force     # 全部自動 entry 重新生成
node scripts/generate-project-copy.mjs --only my-new-repo
node scripts/generate-project-copy.mjs --dry-run   # 只印會做邊幾個，唔 call AI、唔寫檔
```

`--force` 同 `--only` **只作用於沒有 `projects.ts` 手寫 entry 嘅 repo**；
如果 `--only` 指去手寫 entry（例如 `Travel`），印 warning 並跳過，唔會寫出永遠被遮蓋嘅死 entry。

行為：

- 讀 `src/lib/projects.ts` 抽 key（同 `localize-readme-images.mjs` 一樣用 regex）。
- 讀／寫 `src/lib/generated-projects.json`。
- **Reconcile / prune**：每次跑都重新計 eligible repo 清單；`generated-projects.json`
  入面有、但 repo 已經刪除／轉 private／archived／變 fork 嘅 key，一律移除。
  移除會令 sitemap 同步縮返，`/projects/<slug>` 因為 GitHub 404 而 404。
- **`sourceHash` 定義**（要穩定、避免無謂 churn）：
  ```
  sha256(JSON.stringify({
    description, topics, language, homepage,
    readme: normalizedReadme.slice(0, 6000)   // 去 front-matter、連續空白、圖片/badge
  }))
  ```
  **明確不包括** `pushed_at` / `updated_at` / stars / forks，所以普通 push 唔會重寫文案。
  README 超過 6000 字之後嘅改動唔會觸發重生成（可用 `--force` 手動解決）。
- **README 缺失／空白／抓取失敗**：
  - 有 `description` → 只用 metadata 生成（prompt 會講明「冇 README，唔准推測功能」），
    文案會保守，但 card 照出。
  - 連 `description` 都冇 → 跳過該 repo（唔出 card），記錄 warning，**唔會令 run 失敗**。
- 有 `AI_API_KEY` 才 call AI；`--dry-run` 只印清單 exit 0；正常模式但冇 key exit 1。
- 每個 repo 獨立 try/catch；成功嘅照寫，失敗嘅記錄，最後如果有 **AI／API 錯誤** exit 1
  （Action 會紅）；單純「冇嘢寫」唔算失敗。
- 冇改動就唔寫檔（Action 唔會 commit）。

### 5.4 AI 呼叫（OpenAI-compatible，唔加 SDK）

環境變數：

| 變數 | 必填 | 例 |
|---|---|---|
| `AI_API_KEY` | 是 | provider key |
| `AI_BASE_URL` | 否，預設 OpenRouter | `https://openrouter.ai/api/v1` / `https://generativelanguage.googleapis.com/v1beta/openai/` |
| `AI_MODEL` | 否，預設 `google/gemma-4-31b-it:free` | `gemini-2.5-flash` / `gpt-4.1-mini` |

Request：`POST {AI_BASE_URL}/chat/completions`，`response_format: { type: "json_object" }`，
`temperature: 0.7`，`max_tokens: 1200`，timeout 60s，失敗重試 1 次。

Prompt 要點：

- 角色：幫 TLamT（香港自學前端）寫 portfolio 文案。
- 語氣：**書面廣東話**，口語、直接、少少幽默，唔用 corporate tone、唔用 emoji、
  唔用「旨在」「致力」呢類字。
- 英文版要自然，唔係直譯。
- `why` / `learned` 用第一人稱，**只可以講 README 同 repo metadata 支持得到嘅嘢**；
  唔確定就寫得保守，唔准發明功能、數據、獎項、用戶數。
- 用 `projects.ts` 入面 2 個現有 entry 做 few-shot（sushiro + weather）。
- 輸入：repo 名、description、language、topics、homepage、README 摘錄。
- 輸出：嚴格 JSON，8 個 string key，唔准 markdown code fence。

Validation（AI 回覆後）：

- 去掉 ```json fence、`JSON.parse`。
- 8 個 key 全部存在、非空、係 string。
- 長度：`name` ≤ 12、`nameEn` ≤ 40、`description` 30–160、
  `descriptionEn` 20–220、`why`/`learned` 40–300（英文字元上限放寬 1.8×）。
- 唔准含 `<script`、`javascript:`、URL 以外嘅 markdown link。
- 失敗：將錯誤塞返 prompt 重試一次；再失敗就該 repo 跳過並記錄。

### 5.5 Workflow：`.github/workflows/generate-project-copy.yml`

```yaml
name: Generate project copy
on:
  schedule:
    - cron: "0 */6 * * *"      # UTC，每 6 小時
  workflow_dispatch:

permissions:
  contents: write

concurrency:
  group: generate-project-copy
  cancel-in-progress: false

jobs:
  generate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - name: Generate
        run: node scripts/generate-project-copy.mjs
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          AI_API_KEY:   ${{ secrets.AI_API_KEY }}
          AI_BASE_URL:  ${{ vars.AI_BASE_URL }}
          AI_MODEL:     ${{ vars.AI_MODEL }}
      - name: Commit
        run: |
          if git diff --quiet -- src/lib/generated-projects.json; then
            echo "no changes"; exit 0
          fi
          git config user.name  "tlamt-copy-bot"
          git config user.email "tlamt-copy-bot@users.noreply.github.com"
          git add src/lib/generated-projects.json
          git commit -m "chore: auto-generate project copy"
          git push
      - name: Trigger Vercel deploy
        if: ${{ env.VERCEL_DEPLOY_HOOK != '' }}
        env:
          VERCEL_DEPLOY_HOOK: ${{ secrets.VERCEL_DEPLOY_HOOK }}
        run: curl -fsS -X POST "$VERCEL_DEPLOY_HOOK"
```

> 註：用 `GITHUB_TOKEN` push 嘅 commit，Vercel **可能**因為 commit author 驗證而
> 唔 deploy（官方 KB 有講）。所以 `VERCEL_DEPLOY_HOOK` 要當**必要**：
> Vercel → Project → Settings → Git → Deploy Hooks → 建一個 `main` hook，
> 貼落 GitHub secret `VERCEL_DEPLOY_HOOK`。咁 commit 完一定 deploy。

### 5.6 Runtime 合併：`src/lib/github.ts`

```ts
import generatedProjects from "@/lib/generated-projects.json"

const GENERATED = generatedProjects as Record<string, ProjectMeta>

function metaFor(slug: string): ProjectMeta | undefined {
  return PROJECT_META[slug] ?? GENERATED[slug]
}
```

- `getProjects()`：filter 不變，`toProject(r)` 改用 `metaFor(r.name)`。
- 首頁可見性：有手寫／自動文案或 repo `description` → 照出；兩樣都冇但 README 存在 →
  照出（Action 會補文案）；連 README 都冇 → 隱藏，唔出空 card。
- `getProjects()` 嘅 GitHub 失敗 fallback：由 `Object.values(PROJECT_META)` 改成
  `[...Object.values(PROJECT_META), ...GENERATED entries 唔喺 PROJECT_META 嘅]`，
  令自動 project 唔會因為 rate limit 或 GitHub 短暫故障而消失。
- `getProject(slug)` 改成：
  1. `PROJECT_META[slug]` 有（手寫）→ 用；GitHub fetch 失敗就 `fromMeta`，
     網站唔會因為 GitHub outage 而 404 咗手寫 project。
  2. `GENERATED[slug]` 有（自動）→ 用，但**要求 repo 仍然存在**：
     GitHub 404 → `null`（就算 prune 未跑到，都唔會留低死 link）。
  3. 兩者都冇 → `GET /repos/TLamT/{slug}`；404 → `null`（真係唔存在先 404）；private → `null`。
  4. 存在 → 用 `toProject(repo)`，冇 meta 時 fallback：
     `name = repo.name`、`description = repo.description ?? 現有中文 fallback`、
     `why`/`learned` = 空（detail page 本身已經有條件渲染）。
- 咁樣就算 Action 未跑、AI 死咗，新 repo 嘅 detail page 都開得入，只係文案樸素。

### 5.7 其他要改嘅位

| 檔案 | 改動 |
|---|---|
| `src/lib/github-url.ts`（新） | 搬 `githubRawBase()` 過嚟（client-safe、無 Node API）；`project-detail.tsx` 改為 import 呢個 |
| `src/lib/github.ts` | 合併 `GENERATED`；**保持 server-only**（唔再由任何 client component import value） |
| `src/lib/projects.ts` | `ProjectMeta` 加 optional `auto?`、`generatedAt?`、`sourceHash?`；`PROJECT_META` 內容不變 |
| `src/app/projects/[slug]/page.tsx` | 用 `node:fs` `existsSync` 計 `hasScreenshot`，傳畀 `ProjectDetail` |
| `src/app/projects/[slug]/project-detail.tsx` | `hasScreenshot` 為 false 時唔渲染 `<Image>`（避免爆圖）；`why`/`learned` 已經有條件渲染，唔改 |
| `src/app/sitemap.ts` | key = `PROJECT_META` ∪ `GENERATED` |
| `scripts/localize-readme-images.mjs` | repo 清單加入 `generated-projects.json` 嘅 key |
| `README.md` | 加「自動文案」一節：secrets、手動 override、點重生成 |
| `package.json` | 加 `"generate-copy": "node scripts/generate-project-copy.mjs"` |

### 5.8 Failure modes

| 情況 | 結果 |
|---|---|
| 冇 `AI_API_KEY` | script exit 1，唔改檔；網站照舊（新 repo 用 fallback 文案，detail 開得入） |
| AI 回覆唔係 valid JSON | 重試 1 次；再失敗跳過該 repo，其他照做，Action 紅 |
| GitHub API rate limit / 網絡 | script exit 1，唔改檔；網站首頁 fallback 會用本地 `PROJECT_META` + `GENERATED`，唔會少咗 project |
| Repo 刪除／轉 private／archived／變 fork | 下一個排程 prune 走個 key；detail 即時 404（即使未 prune，`getProject` 都會 re-check liveness） |
| README 冇／空白 | 只用 metadata 保守生成；連 description 都冇就跳過，唔令 run 失敗 |
| Bot commit 冇觸發 Vercel | **建議一定要設 Deploy Hook**（見 §5.5）；冇設就手動 redeploy |
| 出咗一段唔想見嘅文案 | 喺 `projects.ts` 加手寫 entry 即時蓋過；或 `--force` 重生；想消失就將 repo 轉 private／archive |
| README 之後改咗 | `sourceHash` 一變，下次排程自動重寫 |

### 5.9 安全性

- Key 只存在 GitHub repo secret，Action 內使用；唔會入 client bundle、唔會入 git。
- Generated JSON 只含公開 repo 的公開資料。
- Prompt 明文寫死「唔准發明」，加上 validation 擋 HTML/script。

## 6. 一次過設定步驟（實作完成後）

1. GitHub → repo → Settings → Secrets and variables → Actions
   - Secret `AI_API_KEY`
   - Variable `AI_BASE_URL`（可選）
   - Variable `AI_MODEL`（可選）
2. Vercel Deploy Hook → Secret `VERCEL_DEPLOY_HOOK`（**必要**，否則 bot commit 可能唔 deploy）。
3. Merge 實作 → Actions 手動跑一次 `workflow_dispatch` 驗證。
4. 開一個 throwaway public repo 測試：card、detail、sitemap、`?lang=en`、冇圖情況。

## 7. 驗證計劃

- `npm run build` 過（TypeScript + Next build）。
- `npm run lint` 過。
- `--dry-run` 列出正確 repo 清單（排除 tlamt-portfolio、fork、已有手寫 entry）。
- 有 key 時 `--only <test-repo>` 生成一段，人手檢查語氣。
- 本機 `npm run dev` 開新 repo 嘅 card + detail（兩種語言）。
- 確認冇 `public/projects/<id>.png` 時 detail page 唔會爆圖。
- 確認 `sitemap.xml` 有新 slug。
- 確認第二次跑 workflow 冇改動 → 唔會 commit。
- 確認生成文案**冇**出現喺 client bundle（build 完喺 `.next/static` grep 一段文案）。
- 測試 prune：將 test repo 轉 private → 跑 script → key 消失、`/projects/<slug>` 404。
- 測試冇 README 嘅 repo：照出 card，文案保守，run 唔紅。

## 8. 留給 builder 嘅決定

- 揀邊個 AI provider（設計上 env 驅動，唔影響架構）；預設 OpenRouter free model。
- 排程密度（預設每 6 小時）。
- 新 project 嘅 `featured` 預設（設計：false；想首頁最前的話改一個常數）。
- Prompt 具體字眼同 few-shot 揀邊兩個 entry（建議 sushiro + weather）。
- 自動截圖（明確 out of scope，可另開一個設計）。

## 9. 已知取捨

- AI 寫嘅 `why` / `learned` 有機會同真實想法有出入。緩解：few-shot、禁止發明、
  `auto: true` 標記、手寫 entry 可即時覆蓋。質素上限取決於 README 寫得幾詳細。
- 最多遲一個排程（6 小時）才出現。接受，因為換來零首訪延遲。
- 會多咗 bot commit，可接受（每 6 小時最多一次，冇改動就唔 commit）。
