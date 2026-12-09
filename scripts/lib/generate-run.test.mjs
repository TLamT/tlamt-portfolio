import test from "node:test"
import assert from "node:assert/strict"

import { run } from "../generate-project-copy.mjs"
import { computeSourceHash } from "./project-copy.mjs"

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  })
}

function makeRepo(overrides = {}) {
  return {
    name: "ok",
    description: "desc",
    language: "JavaScript",
    topics: [],
    homepage: null,
    default_branch: "main",
    fork: false,
    archived: false,
    private: false,
    ...overrides,
  }
}

function fakeReadFile({ manual = "", generated = {} }) {
  return async (file) => {
    const path = String(file).replaceAll("\\", "/")
    if (path.endsWith("src/lib/projects.ts")) return manual
    if (path.endsWith("src/lib/generated-projects.json")) {
      return JSON.stringify(generated)
    }
    throw new Error(`unexpected read: ${path}`)
  }
}

function githubOnlyFetch(repos) {
  return async (url) => {
    const href = String(url)
    if (href.includes("/users/") && href.includes("/repos")) {
      return jsonResponse(repos)
    }
    if (href.includes("raw.githubusercontent.com")) {
      return new Response("readme", { status: 200 })
    }
    throw new Error(`should not call AI: ${href}`)
  }
}

test("--dry-run 唔寫檔、唔 call AI", async () => {
  const writes = []
  const res = await run({
    args: ["--dry-run"],
    env: {},
    cwd: "C:/repo",
    fetchImpl: githubOnlyFetch([makeRepo()]),
    readFile: fakeReadFile({}),
    writeFile: async (file, content) => writes.push([file, content]),
    log: () => {},
  })
  assert.equal(res.exitCode, 0)
  assert.equal(writes.length, 0)
})

test("prune 走唔再 eligible 嘅 key 並寫檔", async () => {
  const repo = makeRepo()
  const hash = computeSourceHash({ ...repo, readme: "readme" })
  const writes = []
  const res = await run({
    args: [],
    env: { AI_API_KEY: "test-key" },
    cwd: "C:/repo",
    fetchImpl: githubOnlyFetch([repo]),
    readFile: fakeReadFile({
      generated: { gone: { id: "gone" }, ok: { id: "ok", sourceHash: hash } },
    }),
    writeFile: async (file, content) => writes.push([file, content]),
    log: () => {},
  })
  assert.equal(res.exitCode, 0)
  assert.equal(writes.length, 1)
  const written = JSON.parse(writes[0][1])
  assert.deepEqual(Object.keys(written), ["ok"])
})

test("冇 AI_API_KEY（非 dry-run）→ exitCode 1、唔寫檔", async () => {
  const writes = []
  const res = await run({
    args: [],
    env: {},
    cwd: "C:/repo",
    fetchImpl: githubOnlyFetch([makeRepo()]),
    readFile: fakeReadFile({}),
    writeFile: async (file, content) => writes.push([file, content]),
    log: () => {},
  })
  assert.equal(res.exitCode, 1)
  assert.equal(writes.length, 0)
})

test("AI 成功會寫入 auto entry", async () => {
  const copy = {
    name: "測試專案",
    nameEn: "Test Project",
    description:
      "一句廣東話簡介，講清楚個 project 做乜，語氣要自然，唔好扮 corporate tone。",
    descriptionEn: "A one-line English description of what the project does.",
    why: "點解會整呢個 project，用第一人稱講返個真實原因，同埋當時遇到嘅問題同動機。",
    whyEn: "Why I built this project, in the first person, with the real motivation.",
    learned:
      "整呢個 project 學到啲乜，具體講返技術上嘅得著，包括資料結構同錯誤處理。",
    learnedEn: "What I learned while building it, with specific technical takeaways.",
  }
  const writes = []
  const res = await run({
    args: [],
    env: { AI_API_KEY: "test-key", AI_BASE_URL: "https://ai.test/v1" },
    cwd: "C:/repo",
    fetchImpl: async (url, init) => {
      const href = String(url)
      if (href.includes("/users/") && href.includes("/repos")) {
        return jsonResponse([makeRepo()])
      }
      if (href.includes("raw.githubusercontent.com")) {
        return new Response("readme", { status: 200 })
      }
      if (href === "https://ai.test/v1/chat/completions") {
        assert.equal(init.method, "POST")
        assert.equal(init.headers.authorization, "Bearer test-key")
        return jsonResponse({
          choices: [{ message: { content: JSON.stringify(copy) } }],
        })
      }
      throw new Error(`unexpected fetch: ${href}`)
    },
    readFile: fakeReadFile({}),
    writeFile: async (file, content) => writes.push([file, content]),
    log: () => {},
  })
  assert.equal(res.exitCode, 0)
  assert.equal(writes.length, 1)
  const written = JSON.parse(writes[0][1])
  const entry = written.ok
  assert.equal(entry.auto, true)
  assert.equal(entry.featured, false)
  assert.equal(entry.name, "測試專案")
  assert.deepEqual(entry.tags, ["JavaScript"])
  assert.match(entry.sourceHash, /^sha256:/)
})

test("引號包住嘅手寫 key 都會當成 manual", async () => {
  const logs = []
  const res = await run({
    args: ["--dry-run"],
    env: {},
    cwd: "C:/repo",
    fetchImpl: githubOnlyFetch([makeRepo({ name: "Todo-List" })]),
    readFile: fakeReadFile({
      manual:
        'export const PROJECT_META: Record<string, ProjectMeta> = {\n  "Todo-List": {\n    id: "Todo-List",\n  },\n}\n',
    }),
    writeFile: async () => {},
    log: (line) => logs.push(String(line)),
  })
  assert.equal(res.exitCode, 0)
  assert.match(logs.join("\n"), /to generate: none/)
})

test("分頁抓齊超過 100 個 repo，唔會誤 prune", async () => {
  const page1 = Array.from({ length: 100 }, (_, index) =>
    makeRepo({ name: `repo-${index}` })
  )
  const tail = makeRepo({ name: "tail-repo" })
  const logs = []
  const res = await run({
    args: ["--dry-run"],
    env: {},
    cwd: "C:/repo",
    fetchImpl: async (url) => {
      const href = String(url)
      if (href.includes("page=2")) return jsonResponse([tail])
      if (href.includes("/users/") && href.includes("/repos")) {
        return jsonResponse(page1)
      }
      return new Response("", { status: 404 })
    },
    readFile: fakeReadFile({}),
    writeFile: async () => {},
    log: (line) => logs.push(String(line)),
  })
  assert.equal(res.exitCode, 0)
  const output = logs.join("\n")
  assert.match(output, /repo-0/)
  assert.match(output, /tail-repo/)
})

test("AI 4xx 會將 provider 錯誤內容寫入 warning，方便睇 run log", async () => {
  const logs = []
  const res = await run({
    args: [],
    env: { AI_API_KEY: "bad-key" },
    cwd: "C:/repo",
    fetchImpl: async (url) => {
      const href = String(url)
      if (href.includes("/users/") && href.includes("/repos")) {
        return jsonResponse([makeRepo()])
      }
      if (href.includes("raw.githubusercontent.com")) {
        return new Response("readme", { status: 200 })
      }
      return jsonResponse({ error: { message: "No auth credentials found" } }, 401)
    },
    readFile: fakeReadFile({}),
    writeFile: async () => {},
    log: (line) => logs.push(String(line)),
  })
  assert.equal(res.exitCode, 1)
  const output = logs.join("\n")
  assert.match(output, /status 401/)
  assert.match(output, /No auth credentials found/)
})

test("AI 失敗兩次 → exitCode 1，唔寫壞 entry", async () => {
  const writes = []
  const res = await run({
    args: [],
    env: { AI_API_KEY: "test-key" },
    cwd: "C:/repo",
    fetchImpl: async (url) => {
      const href = String(url)
      if (href.includes("/users/") && href.includes("/repos")) {
        return jsonResponse([makeRepo()])
      }
      if (href.includes("raw.githubusercontent.com")) {
        return new Response("readme", { status: 200 })
      }
      return jsonResponse({ choices: [{ message: { content: "not json" } }] })
    },
    readFile: fakeReadFile({}),
    writeFile: async (file, content) => writes.push([file, content]),
    log: () => {},
  })
  assert.equal(res.exitCode, 1)
  assert.equal(writes.length, 0)
})
