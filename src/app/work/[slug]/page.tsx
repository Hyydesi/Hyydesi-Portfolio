import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetail } from "@/components/ProjectDetail";
import { workStories } from "@/data/projects";

type Props = { params: Promise<{ slug: string }> };

/**
 * The case studies that have a share card of their own in `public/og`, named
 * for the slug (Figma 1028:22556 and the four beside it). A story not listed
 * here falls back to the site's own card rather than pointing at a file that
 * is not there: a share card whose image 404s renders as a bare link, which
 * looks the same as having no card at all and is far harder to notice.
 */
const OG_CARDS = new Set([
  "echo-verse",
  "qash",
  "surfcash",
  "klever",
  "newpay-finance",
]);

export function generateStaticParams() {
  return workStories.map((story) => ({ slug: story.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const story = workStories.find((s) => s.slug === slug);
  if (!story) return { title: "Project — Hyydesi Phan" };

  const title = `${story.name} — Hyydesi Phan`;
  // Relative paths are fine: `metadataBase` in the root layout turns them into
  // the absolute URLs a share card needs.
  const images = OG_CARDS.has(slug)
    ? [
        {
          url: `/og/${slug}.jpg`,
          width: 1200,
          height: 630,
          alt: `${story.name}, shown on device`,
        },
      ]
    : undefined;

  return {
    title,
    description: story.about,
    openGraph: {
      type: "article",
      url: `/work/${slug}`,
      title,
      description: story.about,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: story.about,
      images,
    },
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const story = workStories.find((s) => s.slug === slug);
  if (!story) notFound();
  return <ProjectDetail story={story} />;
}
