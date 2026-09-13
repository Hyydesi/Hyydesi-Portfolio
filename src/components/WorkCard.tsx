import type { CSSProperties } from "react";
import type { WorkProject, WorkTag } from "@/data/projects";
import { BLOCK_MS, BLOCK_STAGGER_MS, BlockReveal } from "./BlockReveal";
import { ParallaxImage } from "./ParallaxImage";

/**
 * One project on /work (Figma 183:14604) — thumbnail, headline, one-line blurb
 * and the chip row, in that order down the column.
 *
 * The headline is set in the display face but *not* in caps: the face carries
 * a full lowercase, and the design leaves the sentence as written. That is what
 * the `normal-case` is for — see the paired rule in globals.css, which exists
 * because `.font-display` uppercases by default for the headline work it was
 * written for.
 *
 * The headline is just the project's bracketed name, so it is always one line;
 * the blurb reserves its two lines whether or not it fills them, so a short
 * one doesn't pull its chip row up out of line with the card beside it. The rail's other view is a different shape entirely — see WorkList.
 *
 * The picture drifts inside its frame as the page scrolls; that lives in
 * ParallaxImage, which is why nothing here hovers or scales any more.
 */
/**
 * The entrance on first load (see WorkBrowser): the picture opens behind a mask
 * anchored to its top edge while it slides up into place, and the headline's
 * block reveal starts once the picture is mostly in.
 */
/**
 * Measured off the reference: the mask takes 750ms, barely moving at first and
 * then running hard into the bottom edge — the curve is a fit to its samples.
 */
const MASK_MS = 750;
const MASK_EASE = "cubic-bezier(0.9, 0.15, 0.75, 0.9)";
const TITLE_AFTER_MS = 450;
/** How long a card's entrance runs from its own start, for a two-line headline. */
export const CARD_ENTRANCE_MS = Math.max(MASK_MS, TITLE_AFTER_MS + BLOCK_MS + BLOCK_STAGGER_MS);

export function WorkCard({
  project,
  priority = false,
  intro = null,
  delay = 0,
}: {
  project: WorkProject;
  /** The first card is the page's LCP; it should not wait to be scrolled to. */
  priority?: boolean;
  /** `null` for no entrance, `false` while waiting (hidden), `true` to play. */
  intro?: boolean | null;
  /** When this card's entrance starts. */
  delay?: number;
}) {
  const mask: CSSProperties | undefined =
    intro === null
      ? undefined
      : intro
        ? { animation: `mask-down ${MASK_MS}ms ${MASK_EASE} ${delay}ms both` }
        : { clipPath: "inset(0 0 100% 0)" };
  const slide: CSSProperties | undefined = intro
    ? { animation: `slide-up-in ${MASK_MS}ms ${MASK_EASE} ${delay}ms both` }
    : undefined;

  return (
    <article className="group flex flex-col gap-6">
      <div className="relative aspect-[573/321] w-full overflow-hidden">
        <div className="absolute inset-0" style={mask}>
          <div className="absolute inset-0" style={slide}>
            <ParallaxImage
              src={project.thumbTall}
              sizes="(max-width: 1024px) 100vw, 574px"
              priority={priority}
            />
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-5 px-2">
        <h2 className="font-display text-[24px] leading-[30px] tracking-[0.48px] text-strong normal-case">
          <BlockReveal text={project.title} play={intro} delay={delay + TITLE_AFTER_MS} />
        </h2>
        <p className="min-h-[48px] font-sans text-[20px] leading-[24px] text-muted">
          {project.blurb}
        </p>
        <ul className="flex flex-wrap items-center">
          {project.tags.map((tag) => (
            <Chip key={tag.label} tag={tag} />
          ))}
          <Chip tag={{ label: project.year, bg: project.yearBg }} />
        </ul>
      </div>
    </article>
  );
}

/** One tag chip: a 5px dot, then the label, on the project's own tint. */
function Chip({ tag }: { tag: WorkTag }) {
  return (
    <li
      className="flex items-center gap-2 px-2 py-1"
      style={{ background: tag.bg }}
    >
      <span
        aria-hidden
        className="size-[5px] shrink-0 rounded-full"
        style={{ background: tag.onDark ? "#ffffff" : "var(--color-graphite)" }}
      />
      <span
        className={[
          "font-mono text-[14px] leading-[18px] font-medium whitespace-nowrap",
          tag.onDark ? "text-white" : "text-strong",
        ].join(" ")}
      >
        {tag.label}
      </span>
    </li>
  );
}
