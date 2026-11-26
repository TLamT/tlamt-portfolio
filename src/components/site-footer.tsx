"use client"

import Link from "next/link"

import { GithubIcon } from "@/components/icons"
import { useT } from "@/lib/i18n"
import { GITHUB_HOME } from "@/lib/projects"

export function SiteFooter() {
  const t = useT()

  return (
    <footer className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background">
      <div className="mx-auto flex w-full max-w-none flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:px-6 lg:px-10 2xl:px-16">
        <p>{t("footer.by")}</p>
        <Link
          href={GITHUB_HOME}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 transition-colors hover:text-foreground"
        >
          <GithubIcon className="size-4" />
          github.com/TLamT
        </Link>
      </div>
    </footer>
  )
}
