export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://tlamt-portfolio.vercel.app"

export function localeSearchParams(lang?: string | string[]): {
  isEn: boolean
  query: string
} {
  const isEn = (Array.isArray(lang) ? lang[0] : lang) === "en"
  return { isEn, query: isEn ? "?lang=en" : "" }
}

export function localeHref(path: string, isEn: boolean): string {
  const [pathname, hash] = path.split("#", 2)
  const query = isEn ? "?lang=en" : ""
  return `${pathname}${query}${hash ? `#${hash}` : ""}`
}
