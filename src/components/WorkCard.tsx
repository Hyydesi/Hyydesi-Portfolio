import Link from "next/link";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import type { WorkProject } from "@/data/projects";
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
 * The whole card is the link into the project's page, /work/<slug>. A project
 * with a `hoverVideo` plays it over the thumbnail while the card is hovered;
 * a `hoverVideoTall` plays inside the drifting picture instead, in step with it.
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
  const [hovering, setHovering] = useState(false);
  const slide: CSSProperties | undefined = intro
    ? { animation: `slide-up-in ${MASK_MS}ms ${MASK_EASE} ${delay}ms both` }
    : undefined;

  return (
    <Link
      href={`/work/${project.slug}`}
      className="group flex flex-col gap-6"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovering(true)}
      onPointerLeave={() => setHovering(false)}
    >
      <div className="relative aspect-[573/321] w-full overflow-hidden">
        <div className="absolute inset-0" style={mask}>
          <div className="absolute inset-0" style={slide}>
            <ParallaxImage
              src={project.thumbTall}
              sizes="(min-width: 744px) 50vw, 100vw"
              priority={priority}
            >
              {project.hoverVideoTall ? (
                <HoverVideo src={project.hoverVideoTall} play={hovering} />
              ) : null}
            </ParallaxImage>
          </div>
          {project.hoverVideo ? <HoverVideo src={project.hoverVideo} play={hovering} /> : null}
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-5 px-2 tab:gap-3 tab:px-0">
        <h2 className="font-display text-[24px] leading-[30px] tracking-[0.48px] text-strong normal-case">
          <BlockReveal text={project.title} play={intro} delay={delay + TITLE_AFTER_MS} />
        </h2>
        {/* The blurb with its tags close under it. */}
        <div className="flex flex-col gap-3">
          <p className="font-sans text-[20px] leading-[28px] text-muted tab:text-[17px] tab:leading-[25px]">{project.blurb}</p>
          <ul className="flex flex-wrap items-center gap-2">
            {[...project.tags, project.year].map((label) => (
              <Chip key={label} label={label} />
            ))}
          </ul>
        </div>
      </div>
    </Link>
  );
}

/**
 * The hover clip: nothing is fetched until the first hover, and it only fades
 * in once it is actually playing, so a slow first load shows the thumbnail
 * rather than a blank frame. Leaving the card fades it out and rewinds it, so
 * every hover starts the clip from the top. With reduced motion asked for it
 * never plays.
 */
const HOVER_FADE_MS = 300;

function HoverVideo({ src, play }: { src: string; play: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [shown, setShown] = useState(false);
  const [requested, setRequested] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (!play) {
      video.pause();
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The first hover only gives the video its source; this runs again once
    // that has rendered, and plays it.
    if (!requested) {
      setRequested(true);
      return;
    }
    // A play() cut short by a pause isn't worth reporting.
    video.play().catch(() => {});
  }, [play, requested]);

  return (
    <video
      ref={ref}
      src={requested ? src : undefined}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      aria-hidden
      onPlaying={() => setShown(true)}
      onPause={() => setShown(false)}
      onTransitionEnd={(event) => {
        if (!shown) event.currentTarget.currentTime = 0;
      }}
      className="pointer-events-none absolute inset-0 size-full object-cover transition-opacity ease-out"
      style={{ opacity: play && shown ? 1 : 0, transitionDuration: `${HOVER_FADE_MS}ms` }}
    />
  );
}

/** One tag chip (Figma 380:27148): a 5px dot, then the label, on grey. */
function Chip({ label }: { label: string }) {
  return (
    <li className="flex items-center gap-2 bg-[#d7d7d7] px-2 py-1 text-graphite">
      <span aria-hidden className="size-[5px] shrink-0 rounded-full bg-current" />
      <span className="font-mono text-[14px] leading-[18px] font-medium whitespace-nowrap">
        {label}
      </span>
    </li>
  );
}
