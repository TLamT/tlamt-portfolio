"use client"

import Link from "next/link"
import { Home, RotateCcw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n"

export default function Error({
  retry,
}: {
  error: Error & { digest?: string }
  retry: () => void
}) {
  const t = useT()

  return (
    <section className="mx-auto flex w-full max-w-none flex-col items-center px-4 py-32 text-center sm:px-6 lg:px-10 2xl:px-16">
      <h1 className="text-3xl font-semibold tracking-tight">{t("error.title")}</h1>
      <p className="mt-4 text-muted-foreground">{t("error.desc")}</p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button size="lg" className="rounded-full" onClick={retry}>
          <RotateCcw />
          {t("error.retry")}
        </Button>
        <Button asChild size="lg" variant="outline" className="rounded-full">
          <Link href="/">
            <Home />
            {t("error.home")}
          </Link>
        </Button>
      </div>
    </section>
  )
}
