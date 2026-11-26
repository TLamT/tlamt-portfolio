"use client"

import * as React from "react"
import { usePathname, useRouter } from "next/navigation"

export type Locale = "zh-HK" | "en"

export const LOCALES: Locale[] = ["zh-HK", "en"]

export type Dict = {
  "header.projects": string
  "header.github": string
  "header.contact": string
  "header.about": string
  "header.menu": string
  "header.menuClose": string
  "hero.badge": string
  "hero.titleA": string
  "hero.titleB": string
  "hero.subtitle": string
  "hero.ctaProjects": string
  "hero.ctaGithub": string
  "marquee.aria": string
  "marquee.items": string[]
  "projects.eyebrow": string
  "projects.titleA": string
  "projects.titleB": string
  "projects.desc": string
  "projects.empty": string
  "projects.search": string
  "projects.all": string
  "projects.none": string
  "about.eyebrow": string
  "about.title": string
  "about.p1": string
  "about.p2": string
  "about.skills": string
  "footer.by": string
  "contact.title": string
  "contact.desc": string
  "contact.close": string
  "contact.hint": string
  "project.back": string
  "project.play": string
  "project.source": string
  "project.updated": string
  "project.language": string
  "project.offline": string
  "project.readme": string
  "project.why": string
  "project.learned": string
  "notFound.sub": string
  "notFound.back": string
  "error.title": string
  "error.desc": string
  "error.retry": string
  "error.home": string
  "easter.unlocked": string
}

export const dictionaries: Record<Locale, Dict> = {
  "zh-HK": {
    "header.projects": "專案",
    "header.github": "GitHub",
    "header.contact": "聯絡",
    "header.about": "關於我",
    "header.menu": "開啟選單",
    "header.menuClose": "關閉選單",
    "hero.badge": "香港 · 自學前端",
    "hero.titleA": "TLamT。",
    "hero.titleB": "收工後整嘅 web 嘢。",
    "hero.subtitle": "壽司郎排隊、2048、巴士同天氣。想睇就撳落去。",
    "hero.ctaProjects": "睇下我嘅專案",
    "hero.ctaGithub": "GitHub 主頁",
    "marquee.aria": "常用技術",
    "marquee.items": [
      "Next.js",
      "React 19",
      "TypeScript",
      "Tailwind CSS v4",
      "shadcn/ui",
      "JavaScript",
      "GitHub API",
      "繁體中文",
      "香港人做㗎",
      "實用小工具",
      "Vite",
      "HTML / CSS",
    ],
    "projects.eyebrow": "Projects",
    "projects.titleA": "我整過嘅",
    "projects.titleB": "啲嘢",
    "projects.desc":
      "下面全部都係我喺 GitHub 公開嘅作品。撳入去可以睇埋 README 同原始碼。",
    "projects.empty": "GitHub 暫時攞唔到資料，稍後再嚟睇下？",
    "projects.search": "搜尋專案…",
    "projects.all": "全部",
    "projects.none": "搵唔到相符嘅專案。",
    "about.eyebrow": "關於我",
    "about.title": "我係 TLamT，香港人，自學前端。",
    "about.p1": "平時用公開 API 整啲小工具，好多都同香港有關——壽司郎要等多耐、巴士幾時到。",
    "about.p2": "做完就放上 Vercel，冇咩儀式感。",
    "about.skills": "用緊嘅技術",
    "footer.by": "TLamT · 香港 · 2026",
    "contact.title": "搵我傾偈",
    "contact.desc": "揀個你方便嘅方法，我都會覆你。",
    "contact.close": "關閉",
    "contact.hint": "通常一日內回覆，急事用 WhatsApp 最快。",
    "project.back": "返去全部專案",
    "project.play": "去玩下",
    "project.source": "GitHub 原始碼",
    "project.updated": "最近更新",
    "project.language": "語言",
    "project.offline": "GitHub 暫時攞唔到，下面係基本資料。",
    "project.readme": "README",
    "project.why": "點解整",
    "project.learned": "學到咩",
    "notFound.sub": "呢個頁搵唔到。",
    "notFound.back": "返去主頁",
    "error.title": "出咗少少事。",
    "error.desc": "再試一次，或者返去主頁。",
    "error.retry": "再試一次",
    "error.home": "返去主頁",
    "easter.unlocked": "你搵到喇。",
  },
  en: {
    "header.projects": "Projects",
    "header.github": "GitHub",
    "header.contact": "Contact",
    "header.about": "About",
    "header.menu": "Open menu",
    "header.menuClose": "Close menu",
    "hero.badge": "Hong Kong · Self-taught frontend",
    "hero.titleA": "TLamT.",
    "hero.titleB": "Web stuff I make after work.",
    "hero.subtitle": "Sushiro queues, 2048, buses and weather. Click through if you're curious.",
    "hero.ctaProjects": "See my projects",
    "hero.ctaGithub": "GitHub Home",
    "marquee.aria": "Tech stack",
    "marquee.items": [
      "Next.js",
      "React 19",
      "TypeScript",
      "Tailwind CSS v4",
      "shadcn/ui",
      "JavaScript",
      "GitHub API",
      "Chinese",
      "Made in HK",
      "Small useful tools",
      "Vite",
      "HTML / CSS",
    ],
    "projects.eyebrow": "Projects",
    "projects.titleA": "Things I",
    "projects.titleB": "built",
    "projects.desc":
      "All public projects on my GitHub. Click through for the README and source code.",
    "projects.empty": "Can't reach GitHub right now — check back later?",
    "projects.search": "Search projects…",
    "projects.all": "All",
    "projects.none": "No matching projects.",
    "about.eyebrow": "About",
    "about.title": "I'm TLamT. Hong Kong, self-taught frontend.",
    "about.p1": "I build small tools with public APIs, mostly things I actually wanted to know — how long the Sushiro queue is, when the bus turns up.",
    "about.p2": "Then I ship them to Vercel. No big ceremony.",
    "about.skills": "Tech I use",
    "footer.by": "TLamT · Hong Kong · 2026",
    "contact.title": "Let's talk",
    "contact.desc": "Pick whatever works for you — I'll get back to you.",
    "contact.close": "Close",
    "contact.hint":
      "I usually reply within a day; WhatsApp is fastest for anything urgent.",
    "project.back": "Back to all projects",
    "project.play": "Try it",
    "project.source": "Source on GitHub",
    "project.updated": "Last updated",
    "project.language": "Language",
    "project.offline": "GitHub is unavailable right now — showing the basics.",
    "project.readme": "README",
    "project.why": "Why I built it",
    "project.learned": "What I learned",
    "notFound.sub": "This page can't be found.",
    "notFound.back": "Back home",
    "error.title": "Something went wrong.",
    "error.desc": "Try again, or head back home.",
    "error.retry": "Try again",
    "error.home": "Back home",
    "easter.unlocked": "Found you.",
  },
}

export const LocaleContext = React.createContext<{
  locale: Locale
  setLocale: (locale: Locale) => void
} | null>(null)

export function LocaleProvider({
  children,
  initialLocale = "zh-HK",
}: {
  children: React.ReactNode
  initialLocale?: Locale
}) {
  const [locale, setLocaleState] = React.useState<Locale>(initialLocale)
  const router = useRouter()
  const pathname = usePathname()

  const setLocale = React.useCallback(
    (next: Locale) => {
      setLocaleState(next)
      const search = new URLSearchParams(window.location.search)
      if (next === "en") search.set("lang", "en")
      else search.delete("lang")
      const query = search.toString()
      const hash = window.location.hash
      router.replace(`${pathname}${query ? `?${query}` : ""}${hash}`, {
        scroll: false,
      })
    },
    [pathname, router]
  )

  React.useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("lang")
    const saved = localStorage.getItem("locale") as Locale | null
    const initial: Locale =
      fromUrl === "en" || fromUrl === "zh-HK"
        ? fromUrl
        : saved && LOCALES.includes(saved)
          ? saved
          : "zh-HK"

    if (fromUrl) {
      const id = setTimeout(() => setLocaleState(initial), 0)
      return () => clearTimeout(id)
    }
    if (initial === "en") {
      // Keep the URL and server metadata in sync with the saved locale.
      const id = setTimeout(() => setLocale(initial), 0)
      return () => clearTimeout(id)
    }
  }, [setLocale])

  React.useEffect(() => {
    localStorage.setItem("locale", locale)
    document.documentElement.lang = locale
  }, [locale])

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  )
}

export function useLocale(): Locale {
  const ctx = React.useContext(LocaleContext)
  return ctx?.locale ?? "zh-HK"
}

export function useLocaleContext() {
  const ctx = React.useContext(LocaleContext)
  return ctx ?? { locale: "zh-HK" as Locale, setLocale: () => {} }
}

export function useT() {
  const locale = useLocale()
  return React.useCallback(
    <K extends keyof Dict>(key: K): Dict[K] =>
      dictionaries[locale][key] as Dict[K],
    [locale]
  )
}
