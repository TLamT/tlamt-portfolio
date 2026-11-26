import { Suspense } from "react";
import type { Metadata } from "next";

import { AboutSection } from "@/components/about-section";
import { Hero } from "@/components/hero";
import { ProjectBrowser } from "@/components/project-browser";
import { ProjectsHeading } from "@/components/projects-heading";
import { Reveal } from "@/components/reveal";
import { VibeMarquee } from "@/components/vibe-marquee";
import { getProjects } from "@/lib/github";
import { localeSearchParams } from "@/lib/site";

type Props = { searchParams: Promise<{ lang?: string | string[] }> };

export const revalidate = 3600;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { isEn } = localeSearchParams((await searchParams).lang);
  const title = isEn
    ? "TLamT · Web stuff I make after work"
    : "TLamT · 收工後整嘅 web 嘢";
  const description = isEn
    ? "Sushiro queues, 2048, buses and weather — side projects by TLamT, a self-taught frontend developer in Hong Kong."
    : "壽司郎排隊、2048、巴士同天氣 — 香港人 TLamT 收工後整嘅 web 嘢。";

  return {
    title,
    description,
    alternates: {
      canonical: isEn ? "/?lang=en" : "/",
      languages: { "zh-HK": "/", en: "/?lang=en" },
    },
    openGraph: { locale: isEn ? "en_GB" : "zh_HK", title, description },
  };
}

async function ProjectGrid() {
  const projects = await getProjects();

  if (projects.length === 0) {
    return (
      <p className="rounded-2xl border border-border bg-card/60 p-8 text-center text-muted-foreground">
        GitHub 暫時攞唔到資料，稍後再嚟睇下？
      </p>
    );
  }

  return <ProjectBrowser projects={projects} />;
}

export default function Home() {
  return (
    <>
      <Hero />
      <VibeMarquee />
      <AboutSection />

      <section id="projects" className="scroll-mt-24">
        <div className="mx-auto w-full max-w-none px-4 py-20 sm:px-6 lg:px-10 2xl:px-16">
          <Reveal>
            <ProjectsHeading />
          </Reveal>

          <div className="mt-10">
            <Suspense
              fallback={
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-56 animate-pulse rounded-3xl border border-border bg-card/40"
                    />
                  ))}
                </div>
              }
            >
              <ProjectGrid />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
