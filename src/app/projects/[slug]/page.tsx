import type { Metadata } from "next";
import { existsSync } from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";

import { getProject, getReadme } from "@/lib/github";
import { localeSearchParams } from "@/lib/site";
import { ProjectDetail } from "./project-detail";

// No generateStaticParams: render on demand instead of calling GitHub during
// `next build` (unauthenticated builds hit the 60/hr rate limit). The fetch()
// calls in src/lib/github.ts still use ISR via `next.revalidate`.
export const revalidate = 3600;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return {};

  const { isEn } = localeSearchParams((await searchParams).lang);
  const title = isEn ? project.nameEn : project.name;
  const description = isEn ? project.descriptionEn : project.description;

  return {
    title,
    description,
    alternates: {
      canonical: isEn ? `/projects/${slug}?lang=en` : `/projects/${slug}`,
      languages: {
        "zh-HK": `/projects/${slug}`,
        en: `/projects/${slug}?lang=en`,
      },
    },
    openGraph: { locale: isEn ? "en_GB" : "zh_HK", title, description },
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) notFound();

  const readme = await getReadme(project.repo, project.defaultBranch);
  const hasScreenshot = existsSync(
    path.join(process.cwd(), "public", "projects", `${project.id}.png`)
  );

  return (
    <ProjectDetail
      project={project}
      readme={readme}
      hasScreenshot={hasScreenshot}
    />
  );
}
