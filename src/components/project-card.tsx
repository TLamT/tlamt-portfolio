"use client"

import Link from "next/link"
import { ArrowUpRight } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { useLocale } from "@/lib/i18n"
import type { Project } from "@/lib/github"
import { localeHref } from "@/lib/site"

export function ProjectCard({ project }: { project: Project }) {
  const locale = useLocale()
  const isEn = locale === "en"
  const name = isEn ? project.nameEn : project.name
  const description = isEn ? project.descriptionEn : project.description

  return (
    <Link
      href={localeHref(`/projects/${project.id}`, isEn)}
      className="group relative flex h-full min-h-56 flex-col overflow-hidden rounded-3xl border border-border bg-card/60 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-foreground/25"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-xl font-bold tracking-tight">{name}</h3>
        <ArrowUpRight className="size-5 shrink-0 text-muted-foreground transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
      </div>

      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-foreground/80">
        {description}
      </p>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
        <div className="flex flex-wrap gap-1.5">
          {project.tags.slice(0, 4).map((tag) => (
            <Badge key={tag} variant="secondary" className="rounded-full">
              {tag}
            </Badge>
          ))}
        </div>
        <span className="text-xs text-muted-foreground">
          {project.language ?? "—"}
        </span>
      </div>
    </Link>
  )
}
