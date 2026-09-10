"use client";

import { useMemo, useState } from "react";
import { projects, workFilters } from "@/data/projects";
import { ProjectCard } from "./ProjectCard";

export function WorkGrid() {
  const [active, setActive] = useState(workFilters[0]);

  const visible = useMemo(
    () => projects.filter((project) => project.category === active),
    [active],
  );

  return (
    <div className="flex flex-col gap-[33px]">
      <div className="no-scrollbar -mx-6 overflow-x-auto px-6">
        <div className="flex w-max items-center gap-8 bg-white px-4 py-2 sm:gap-[60px]">
          {workFilters.map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActive(filter)}
              className={[
                "font-mono text-[14px] whitespace-nowrap uppercase transition-colors",
                filter === active
                  ? "font-bold tracking-[0.28px] text-navy"
                  : "tracking-[0.98px] text-ink hover:text-navy",
              ].join(" ")}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {visible.length > 0 ? (
        // Cards are a fixed 684×450 (ProjectCard), so this wraps them at
        // that width instead of a 2-col grid stretching them to fill the row.
        <div className="grid grid-cols-1 gap-x-1 gap-y-6 lg:grid-cols-2">
          {visible.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      ) : (
        <p className="py-24 font-mono text-[14px] tracking-[0.28px] text-grey uppercase">
          Nothing here yet — {active} is coming soon.
        </p>
      )}
    </div>
  );
}
