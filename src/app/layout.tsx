import { headers } from "next/headers";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";

import { CursorGlow } from "@/components/cursor-glow";
import { Konami } from "@/components/konami";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LocaleProvider } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "TLamT · Side Projects",
    template: "%s · TLamT",
  },
  description:
    "香港人 TLamT 收工後整嘅 web 嘢 —— 壽司郎排隊、2048、巴士同天氣。",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#0f0b1a",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const headerList = await headers();
  const initialLocale =
    headerList.get("x-site-locale") === "en" ? "en" : "zh-HK";

  return (
    <html lang={initialLocale} className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} flex min-h-svh flex-col antialiased`}
      >
        <LocaleProvider initialLocale={initialLocale}>
          <CursorGlow />
          <Konami />
          <SiteHeader />
          <main className="flex-1 pb-[117px] sm:pb-[85px]">{children}</main>
          <SiteFooter />
          <Analytics />
        </LocaleProvider>
      </body>
    </html>
  );
}
