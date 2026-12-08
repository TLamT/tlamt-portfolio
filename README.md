# TLamT · Side Projects

Portfolio site for TLamT. Built with Next.js 16 (App Router), TypeScript and Tailwind CSS v4.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

Other scripts:

```bash
npm run lint
npm run build
npm run start
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | No | Raises the GitHub API rate limit from 60 to 5,000 requests/hour. |
| `NEXT_PUBLIC_SITE_URL` | No | Canonical domain used in metadata, sitemap and robots. Defaults to `https://tlamt-portfolio.vercel.app`. |
| `AI_API_KEY` | For generation only | OpenAI-compatible API key used by `scripts/generate-project-copy.mjs`. Never exposed to the browser. |
| `AI_BASE_URL` | No | API base URL. Defaults to `https://openrouter.ai/api/v1`. |
| `AI_MODEL` | No | Model id. Defaults to `google/gemma-4-31b-it:free`. |

Put them in `.env.local` for local script runs.

## Where the data comes from

- Repo list: `https://api.github.com/users/TLamT/repos`
- README: `https://raw.githubusercontent.com/TLamT/<repo>/<branch>/README.md`
- Requests use ISR (`next.revalidate: 3600`) in `src/lib/github.ts`, so a deploy does not hit GitHub on every page view. Project pages render on first visit instead of at build time, so builds do not need a GitHub token.
- Raw HTML in READMEs is allow-listed by a small sanitizer in `src/components/markdown.tsx`; README images are served locally from `public/projects/readme/<repo>/` via the generated `src/lib/readme-assets.json` map.
- Human-written names, descriptions, tags and the "why / what I learned" notes live in `src/lib/projects.ts`. Hand-written entries always win.
- Screenshots live in `public/projects/<repo-name>.png` and are shown on project detail pages only; homepage cards are text-only. Missing screenshots are simply skipped.

## Auto-generated project copy

New public repos get Chinese/English names, descriptions, `why` and `learned` automatically — no edit to this repo required.

1. The **Generate project copy** GitHub Action runs every 6 hours (or manually via **Run workflow**). It lists `TLamT`'s public, non-fork, non-archived repos, skips anything already in `src/lib/projects.ts`, reads each README (first 6000 characters) and asks an OpenAI-compatible model for all eight copy fields.
2. It writes `src/lib/generated-projects.json`, commits as `github-actions[bot]`, and calls the Vercel Deploy Hook.
3. The site merges `generated-projects.json` with `projects.ts` at runtime. Hand-written metadata wins; generated entries are `featured: false` and never touch the request path.

Required repository secrets:

| Secret | Purpose |
| --- | --- |
| `AI_API_KEY` | OpenAI-compatible API key. |
| `VERCEL_DEPLOY_HOOK` | Vercel → Settings → Git → Deploy Hooks. Bot commits may not trigger a deploy on their own, so this is required. |

Optional repository variables: `AI_BASE_URL`, `AI_MODEL`.

Ground rules:

- `generated-projects.json` is machine-owned. Do not edit a single entry by hand — the next `sourceHash` change overwrites it.
- To change copy permanently, add an entry to `src/lib/projects.ts`; it always wins.
- To hide a project, make the repo private or archive it. The next run prunes the entry and the detail page 404s.
- To regenerate everything: `npm run generate-copy -- --force`. To preview without calling AI: `npm run generate-copy -- --dry-run`. A dry run still reads READMEs to compute change hashes, but never calls AI and never writes. `--force` and `--only` never touch hand-written entries.
- A repo with no README still gets conservative copy from its description; if it has neither, it is skipped without failing the run and stays hidden from the homepage until it has a description or README.

## Add a project

1. Push a public repo to GitHub, ideally with a README and a description.
2. Wait for the next scheduled run (up to 6 hours) or run **Generate project copy** manually. The project appears with generated copy.
3. Optional: add an entry to `src/lib/projects.ts` to override any field. The key must match the GitHub repo name exactly.
4. Optional: take a screenshot and save it as `public/projects/<repo-name>.png`.
5. Run `npm run localize-readmes` whenever a README image changes. It downloads images into `public/projects/readme/<repo-name>/` and writes `src/lib/readme-assets.json`.

## Languages and SEO

- Default locale is `zh-HK` at `/`.
- English is at `?lang=en`; the locale switcher updates the URL and the server-generated metadata together.
- `sitemap.xml` and `robots.txt` are generated from `src/app/sitemap.ts` and `src/app/robots.ts`.
