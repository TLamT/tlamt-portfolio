"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Clock, ExternalLink, Star } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { GithubIcon } from "@/components/icons"
import { Markdown } from "@/components/markdown"
import { useLocale, useT } from "@/lib/i18n"
import { githubRawBase } from "@/lib/github-url"
import type { Project } from "@/lib/github"
import { localeHref } from "@/lib/site"

function formatDate(iso: string, locale: "zh-HK" | "en"): string {
  return new Date(iso).toLocaleDateString(locale === "zh-HK" ? "zh-HK" : "en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function ProjectDetail({
  project,
  readme,
  hasScreenshot,
}: {
  project: Project
  readme: { content: string; isMarkdown: boolean } | null
  hasScreenshot: boolean
}) {
  const t = useT()
  const locale = useLocale()
  const isEn = locale === "en"
  const name = isEn ? project.nameEn : project.name
  const description = isEn ? project.descriptionEn : project.description
  const why = isEn ? project.whyEn : project.why
  const learned = isEn ? project.learnedEn : project.learned

  return (
    <article className="relative isolate overflow-hidden">
      <div className="mx-auto w-full max-w-none px-4 py-12 sm:px-6 lg:px-10 2xl:px-16">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href={localeHref("/#projects", isEn)}>
            <ArrowLeft />
            {t("project.back")}
          </Link>
        </Button>

        <header className="mt-8">
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
            {name}
          </h1>
          <p className="mt-1 text-muted-foreground">
            {project.repo} · {project.language ?? "—"}
          </p>

          <p className="mt-6 max-w-2xl leading-relaxed">{description}</p>

          <div className="mt-6 flex flex-wrap gap-2">
            {project.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="rounded-full">
                {tag}
              </Badge>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            {project.homepage && (
              <Button asChild size="lg" className="rounded-full">
                <a href={project.homepage} target="_blank" rel="noreferrer">
                  <ExternalLink />
                  {t("project.play")}
                </a>
              </Button>
            )}
            <Button asChild size="lg" variant="outline" className="rounded-full">
              <a href={project.repoUrl} target="_blank" rel="noreferrer">
                <GithubIcon className="size-4" />
                {t("project.source")}
              </a>
            </Button>
          </div>

          {!project.live && (
            <p className="mt-6 text-sm text-muted-foreground">
              {t("project.offline")}
            </p>
          )}

          {hasScreenshot && (
            <div className="relative mx-auto mt-8 aspect-[16/10] w-full max-w-[1800px] overflow-hidden rounded-2xl border border-border bg-muted/30">
              <Image
                src={`/projects/${project.id}.png`}
                alt={`${name} screenshot`}
                fill
                sizes="(max-width: 896px) 100vw, 896px"
                loading="eager"
                fetchPriority="high"
                className="object-cover object-top"
              />
            </div>
          )}

          {project.live && (
            <dl className="mx-auto mt-8 grid max-w-[1800px] gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-2xl border border-border bg-card/50 px-4 py-3">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <Clock className="size-3.5" />
                  {t("project.updated")}
                </dt>
                <dd className="mt-1 font-medium">
                  {formatDate(project.updatedAt, locale)}
                </dd>
              </div>
              <div className="rounded-2xl border border-border bg-card/50 px-4 py-3">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <Star className="size-3.5" />
                  Stars
                </dt>
                <dd className="mt-1 font-medium">{project.stars}</dd>
              </div>
              <div className="rounded-2xl border border-border bg-card/50 px-4 py-3">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <ExternalLink className="size-3.5" />
                  {t("project.language")}
                </dt>
                <dd className="mt-1 font-medium">{project.language ?? "—"}</dd>
              </div>
            </dl>
          )}
        </header>

        {(why || learned) && (
          <section className="mt-12">
            <div className="mx-auto max-w-4xl">
              {why && (
                <>
                  <h2 className="text-2xl font-bold tracking-tight">
                    {t("project.why")}
                  </h2>
                  <p className="mt-3 leading-relaxed text-foreground/80">{why}</p>
                </>
              )}
              {learned && (
                <>
                  <h2 className="mt-8 text-2xl font-bold tracking-tight">
                    {t("project.learned")}
                  </h2>
                  <p className="mt-3 leading-relaxed text-foreground/80">
                    {learned}
                  </p>
                </>
              )}
            </div>
          </section>
        )}

        {readme && (
          <section className="mt-12">
            <div className="mx-auto max-w-4xl">
              <h2 className="mb-4 text-2xl font-bold tracking-tight">
                {t("project.readme")}
              </h2>
              <div className="rounded-3xl border border-border bg-card/40 p-6 sm:p-8">
                <Markdown
                  content={readme.content}
                  baseUrl={githubRawBase(project.repo, project.defaultBranch)}
                />
              </div>
            </div>
          </section>
        )}
      </div>
    </article>
  )
}
