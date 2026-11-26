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

Put them in `.env.local`.

## Where the data comes from

- Repo list: `https://api.github.com/users/TLamT/repos`
- README: `https://raw.githubusercontent.com/TLamT/<repo>/<branch>/README.md`
- Requests use ISR (`next.revalidate: 3600`) in `src/lib/github.ts`, so a deploy does not hit GitHub on every page view. Project pages render on first visit instead of at build time, so builds do not need a GitHub token.
- Raw HTML in READMEs is allow-listed by a small sanitizer in `src/components/markdown.tsx`; README images are served locally from `public/projects/readme/<repo>/` via the generated `src/lib/readme-assets.json` map.
- Human-written names, descriptions, tags and the "why / what I learned" notes live in `src/lib/projects.ts`.
- Screenshots live in `public/projects/<repo-name>.png` and are shown on project detail pages only; homepage cards are text-only.

## Add a project

1. Push a public repo to GitHub.
2. Add an entry to `src/lib/projects.ts`. The key must match the GitHub repo name exactly, and write both locales for the name, description, "why" and "what I learned" fields.
3. Take a screenshot and save it as `public/projects/<repo-name>.png`. It will appear on that project's detail page.
4. Run `npm run localize-readmes` whenever a README image changes. It downloads images into `public/projects/readme/<repo-name>/` and writes `src/lib/readme-assets.json`.
5. That's it — homepage cards pick up the project metadata and detail pages pick up the screenshot.

## Languages and SEO

- Default locale is `zh-HK` at `/`.
- English is at `?lang=en`; the locale switcher updates the URL and the server-generated metadata together.
- `sitemap.xml` and `robots.txt` are generated from `src/app/sitemap.ts` and `src/app/robots.ts`.
