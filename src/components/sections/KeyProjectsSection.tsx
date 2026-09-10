import { ProjectCard } from "@/components/ProjectCard";
import { projects } from "@/data/projects";

/** Same 2-up grid as /work — just without the title/tags under each photo. */
export function KeyProjectsSection() {
  return (
    <section className="relative flex flex-col pt-[84px] pb-[136px]">
      <h2 className="max-w-[488px] px-6 font-display text-[48px] leading-[45px] tracking-[-0.96px] text-graphite">
        KEY PROJECTS
      </h2>

      <div className="mt-[113px] grid grid-cols-1 gap-1 px-6 lg:grid-cols-2">
        {projects.map((project) => (
          <ProjectCard key={project.slug} project={project} caption={false} />
        ))}
      </div>
    </section>
  );
}
