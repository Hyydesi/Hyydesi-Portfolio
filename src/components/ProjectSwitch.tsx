"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { type WorkStory, workStories } from "@/data/projects";
import { startSlide } from "./slideStore";

/**
 * A thumbnail in a project page's strip. From the hero it slides the next
 * project in (SlideLayer) rather than going through the navy sheet, which
 * PageTransition leaves alone for any link marked `data-slide`.
 */
export function ProjectSwitch({
  from,
  to,
  className,
  children,
}: {
  from: WorkStory;
  to: WorkStory;
  className?: string;
  children: ReactNode;
}) {
  const current = from.slug === to.slug;
  return (
    <Link
      href={`/work/${to.slug}`}
      aria-label={to.name}
      aria-current={current ? "page" : undefined}
      data-slide
      className={className}
      onClick={(event) => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
          return;
        }
        event.preventDefault();
        if (current || document.documentElement.dataset.slide) return;
        const index = (story: WorkStory) => workStories.findIndex((s) => s.slug === story.slug);
        if (window.scrollY > 0) window.scrollTo(0, 0);
        startSlide({ story: to, direction: index(to) > index(from) ? 1 : -1 });
      }}
    >
      {children}
    </Link>
  );
}
