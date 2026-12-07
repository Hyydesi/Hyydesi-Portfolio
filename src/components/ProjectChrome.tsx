import Image from "next/image";
import { type ReactNode, useId } from "react";
import { type WorkStory, workStories } from "@/data/projects";
import { ProjectSwitch } from "./ProjectSwitch";
import { RevealBlock, type Still } from "./Reveal";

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
  "max-w-[max(26.875cqw,280px)] text-[max(1.389cqw,16px)] leading-[1.4] max-md:max-w-none max-md:text-[14px] max-md:leading-[1.4]";

/**
 * The prompt in the bottom-right corner, a coin: a round badge in a white
 * stroke, "Scroll to Explore" running round it over the top and again under
 * the foot, and an arrow down in the middle bobbing as if to lead the way.
 * Every so often the whole coin flips over, front to back and round to the
 * front again — the same face on both sides, so it never reads backwards.
 *
 * `compact` is the phone's, smaller, up in the top bar's right-hand corner:
 * there the paragraph takes the foot's whole row, and the strip of projects
 * that holds the corner on a wider window is left off.
 */
export function ScrollPrompt({ still, compact = false }: { still?: Still; compact?: boolean }) {
  return (
    <RevealBlock
      delay={700}
      still={still}
      className={`shrink-0 ${compact ? "md:hidden" : "max-md:hidden"}`}
    >
      <ScrollCoin className={`text-white ${compact ? "size-[68px]" : "size-[max(9.028cqw,112px)]"}`} />
    </RevealBlock>
  );
}

/**
 * The coin itself, for anywhere that wants it: sized and coloured by
 * `className` (it draws in the current colour).
 */
export function ScrollCoin({ className = "" }: { className?: string }) {
  return (
    <div role="img" aria-label="Scroll to explore" className={`scroll-coin relative font-text ${className}`}>
      <div className="scroll-coin-flip absolute inset-0">
        <CoinFace />
        <CoinFace back />
      </div>
    </div>
  );
}

/** One face of the scroll coin; the back one turned to face the other way. */
function CoinFace({ back = false }: { back?: boolean }) {
  // Two coins can be on screen at once (the page's and the slide layer's),
  // each with two faces, so every face has its own paths for its lines.
  const id = useId();
  const top = `${id}-top`;
  const foot = `${id}-foot`;
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden
      className={`scroll-coin-face absolute inset-0 size-full ${back ? "scroll-coin-back" : ""}`}
    >
      <defs>
        {/* The top line reads over the top, the bottom one under the foot,
            both left to right and upright. */}
        <path id={top} d="M 26,100 A 74,74 0 0 1 174,100" />
        <path id={foot} d="M 13,100 A 87,87 0 0 0 187,100" />
      </defs>
      <circle cx="100" cy="100" r="97" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <g fill="currentColor" fontSize="24" letterSpacing="0.3">
        <text textAnchor="middle">
          <textPath href={`#${top}`} startOffset="50%">
            Scroll to Explore
          </textPath>
        </text>
        <text textAnchor="middle">
          <textPath href={`#${foot}`} startOffset="50%">
            Scroll to Explore
          </textPath>
        </text>
      </g>
      {/* The arrow, a stem with its head swept up on either side. */}
      <g
        className="scroll-badge-arrow"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 100,70 L 100,132" />
        <path d="M 79,111 Q 96,113 100,132 Q 104,113 121,111" />
      </g>
    </svg>
  );
}
