"use client"

import Link from "next/link"
import { Home } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useT } from "@/lib/i18n"

export default function NotFound() {
  const t = useT()

  return (
    <section className="mx-auto flex w-full max-w-none flex-col items-center px-4 py-32 text-center sm:px-6 lg:px-10 2xl:px-16">
      <h1 className="text-5xl font-semibold tracking-tight">404</h1>
      <p className="mt-4 text-muted-foreground">{t("notFound.sub")}</p>
      <Button asChild size="lg" className="mt-8 rounded-full">
        <Link href="/">
          <Home />
          {t("notFound.back")}
        </Link>
      </Button>
    </section>
  )
}
