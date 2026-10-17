import Image from "next/image";
import type { ReactNode } from "react";
import { type WorkStory, workStories } from "@/data/projects";
import { ProjectSwitch } from "./ProjectSwitch";
import { RevealBlock, RevealText, type Still } from "./Reveal";

/**
 * The parts of a project's hero that stay put when it slides over to another
 * project — the strip of thumbnails across the top and the prompt in the
 * bottom-right corner. The page draws them, and so does SlideLayer, on top of
 * the picture it slides in, so they are one and the same on both.
 *
 * Every size is in `cqw` of whatever holds them: the page's <main>, or the
 * slide layer, both as wide as the window.
 */

export const INSET = "max(4.167cqw,20px)";

/** The bar across the top: the name (Figma's 40 Bold) on the left, the strip on the right. */
export function ProjectTopBar({ children }: { children: ReactNode }) {
  return (
    <div
      className="absolute inset-x-0 top-0 flex items-center justify-between gap-6"
      style={{ paddingInline: INSET, paddingBlock: "max(1.389cqw,16px)" }}
    >
      {children}
    </div>
  );
}

export const TITLE_CLASS = "font-display text-[max(2.778cqw,26px)] leading-normal";

/** Every project as a thumbnail — this one outlined in white, the rest held back until the cursor is on them. */
export function ProjectStrip({ story, still }: { story: WorkStory; still?: Still }) {
  return (
    <nav aria-label="Projects" className="hidden items-center gap-[1.111cqw] sm:flex">
      {workStories.map((other, i) => {
        const current = other.slug === story.slug;
        return (
          <RevealBlock
            key={other.slug}
            delay={120 + i * 70}
            still={still}
            className="h-[4.167cqw] w-[6.181cqw]"
          >
            <ProjectSwitch
              from={story}
              to={other}
              className={[
                "relative block size-full overflow-hidden bg-[#f8f7f2] transition-opacity duration-300",
                current ? "border-2 border-white" : "opacity-30 hover:opacity-100",
              ].join(" ")}
            >
              <Image src={other.hero} alt="" fill sizes="90px" className="object-cover" />
            </ProjectSwitch>
          </RevealBlock>
        );
      })}
    </nav>
  );
}

/**
 * Figma 209:20954 — the row along the foot of the window: the paragraph on the
 * left (209:20807, 20 on 20), the prompt on the right.
 */
export function ProjectFoot({ children }: { children: ReactNode }) {
  return (
    <div
      // On a phone, raised clear of the pill nav at the foot.
      className="fixed bottom-[9.333vh] flex items-end justify-between gap-6 font-text max-md:bottom-[96px]"
      style={{ left: INSET, right: INSET }}
    >
      {children}
    </div>
  );
}

/** On a phone the paragraph takes the whole width, set smaller. */
export const ABOUT_CLASS =
  "max-w-[max(26.875cqw,280px)] text-[max(1.389cqw,16px)] leading-[max(1.389cqw,16px)] max-md:max-w-none max-md:text-[14px] max-md:leading-[1.4]";

export function ScrollPrompt({ still }: { still?: Still }) {
  return (
    <RevealText
      text="(Scroll to explore)"
      bar="bg-white"
      delay={700}
      still={still}
      // Left off a phone, where the paragraph takes the row.
      className="shrink-0 text-[max(1.667cqw,16px)] leading-normal whitespace-nowrap max-md:hidden"
    />
  );
}
