import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectDetail } from "@/components/ProjectDetail";
import { workStories } from "@/data/projects";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return workStories.map((story) => ({ slug: story.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const story = workStories.find((s) => s.slug === slug);
  return { title: story ? `${story.name} — Hyydesi Phan` : "Project — Hyydesi Phan" };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const story = workStories.find((s) => s.slug === slug);
  if (!story) notFound();
  return <ProjectDetail story={story} />;
}
