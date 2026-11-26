"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Menu, Sparkles, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ContactDialog } from "@/components/contact-dialog"
import { GithubIcon } from "@/components/icons"
import { LocaleSwitcher } from "@/components/locale-switcher"
import { useLocale, useT } from "@/lib/i18n"
import { GITHUB_HOME } from "@/lib/projects"
import { localeHref } from "@/lib/site"

export function SiteHeader() {
  const t = useT()
  const locale = useLocale()
  const isEn = locale === "en"
  const [menuOpen, setMenuOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!menuOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    document.addEventListener("keydown", onKeyDown)
    document.addEventListener("pointerdown", onPointerDown)
    return () => {
      document.removeEventListener("keydown", onKeyDown)
      document.removeEventListener("pointerdown", onPointerDown)
    }
  }, [menuOpen])

  const links = [
    { href: localeHref("/#projects", isEn), label: t("header.projects") },
    { href: localeHref("/#about", isEn), label: t("header.about") },
  ]

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 w-full max-w-none items-center justify-between px-4 sm:px-6 lg:px-10 2xl:px-16">
        <Link
          href={localeHref("/", isEn)}
          onClick={() => setMenuOpen(false)}
          className="group flex items-center gap-2 font-bold tracking-tight"
        >
          <Sparkles className="size-5 text-fuchsia-400 drop-shadow-[0_0_8px_rgba(232,121,249,0.8)]" />
          <span className="bg-gradient-to-r from-fuchsia-400 via-cyan-300 to-lime-300 bg-clip-text text-transparent">
            TLamT<span className="text-foreground">.dev</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Button key={link.href} asChild variant="ghost" size="sm">
              <Link href={link.href}>{link.label}</Link>
            </Button>
          ))}
          <LocaleSwitcher />
          <Button asChild variant="outline" size="sm">
            <Link href={GITHUB_HOME} target="_blank" rel="noreferrer">
              <GithubIcon className="size-4" />
              {t("header.github")}
            </Link>
          </Button>
          <ContactDialog />
        </nav>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={menuOpen ? t("header.menuClose") : t("header.menu")}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          onClick={() => setMenuOpen((open) => !open)}
          className="md:hidden"
        >
          {menuOpen ? <X /> : <Menu />}
        </Button>
      </div>

      <nav
        id="mobile-nav"
        className={`absolute inset-x-0 top-full border-b border-border/60 bg-background/95 px-4 py-3 backdrop-blur-md md:hidden ${
          menuOpen ? "" : "hidden"
        }`}
      >
        <div className="mx-auto flex w-full max-w-none flex-col gap-1">
          {links.map((link) => (
            <Button
              key={link.href}
              asChild
              variant="ghost"
              className="h-10 w-full justify-start text-base"
              onClick={() => setMenuOpen(false)}
            >
              <Link href={link.href}>{link.label}</Link>
            </Button>
          ))}
          <Button
            asChild
            variant="ghost"
            className="h-10 w-full justify-start text-base"
            onClick={() => setMenuOpen(false)}
          >
            <Link href={GITHUB_HOME} target="_blank" rel="noreferrer">
              <GithubIcon className="size-4" />
              {t("header.github")}
            </Link>
          </Button>

          <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-3">
            <LocaleSwitcher />
            <div onClick={() => setMenuOpen(false)}>
              <ContactDialog />
            </div>
          </div>
        </div>
      </nav>
    </header>
  )
}
