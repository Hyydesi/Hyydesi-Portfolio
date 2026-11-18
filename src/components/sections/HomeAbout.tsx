"use client";

import { Fragment } from "react";
import { useInView } from "@/components/useInView";
import { LoopVideo } from "@/components/LoopVideo";
import { anton } from "@/components/anton";
import { productFlows } from "@/data/projects";
import { aboutIntro } from "@/data/site";

/**
 * Home's About act (Figma 692:60304 → 692:60398), laid on the 1440×750 stage
 * in `%` and `cqw` like the rest of HomeNarrative, which drives it from the
 * page's scroll:
 *
 *   - `letters`: the name, set huge and all but invisible behind everything
 *     (#353535 at 3%), comes up a letter at a time from under its line and
 *     then stays where it is while the rest moves over it;
 *   - `rise`: the column of flows on the left comes up from below the
 *     window (Figma's layout, mirrored);
 *   - `copyIn`: a beat later the line and the body come up into their places
 *     on the right; once the body is home its figures are picked out, a
 *     highlighter swept in behind each;
 *   - `ink`: the line inks in a word at a time, from Figma's 22% grey.
 *
 * The column of flows, once in, runs up the window on its own, round and
 * round, its clips (the Product Design plates) looping as they pass.
 */

/** Each letter of the name sets off this much of the rise after the one before. */
const LETTER_STEP = 0.1;
/**
 * The column's flows, top to bottom, by their Product Design clips: the
 * payment flow, then desktop trading, the badges, the Surfcash site, and
 * trading on a phone.
 */
const REEL = ["payment-flow", "tophat-perp", "surfcash-badge", "surfcash-site", "tophat-perp-mobile"];
/** How long one turn of the column takes: a brisk climb, about 48px a second at 1440. */
const REEL_S = 20;

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const easeOut = (t: number) => 1 - (1 - t) ** 3;

const plates = productFlows.flatMap((flow) => (flow.video ? [flow.video] : []));
const reel = REEL.flatMap((name) => plates.filter((video) => video.src.endsWith(`/${name}.mp4`)));

export function AboutBackdrop({ letters }: { letters: number }) {
  const chars = [...aboutIntro.backdrop];
  const span = 1 - (chars.length - 1) * LETTER_STEP;
  return (
    // Figma 692:60305, stretched across the window: the letters run from 16
    // in to 16 short of the far edge, their tops 25 down. Anton stands in for
    // Tusker Grotesk, drawn out 14% across as the narrower face, and sized to
    // fill that width (its capitals 0.859 of the size, so 364 tall). Set
    // solid, the line's box is what the letters come up through.
    <p
      aria-hidden
      className={`${anton.className} absolute top-[-0.2cqw] left-1/2 flex overflow-hidden text-[29.45cqw] leading-none whitespace-nowrap text-graphite uppercase opacity-[0.03]`}
      style={{ transform: "translateX(-50%) scaleX(1.139)" }}
    >
      {chars.map((ch, i) => {
        const t = easeOut(clamp01((letters - i * LETTER_STEP) / span));
        return (
          <span
            key={i}
            className="inline-block"
            style={{ transform: `translateY(${(1 - t) * 105}%)` }}
          >
            {ch}
          </span>
        );
      })}
    </p>
  );
}

export function AboutCopy({ copyIn, ink }: { copyIn: number; ink: number }) {
  // The figures are swept in once the body has come to rest.
  const settled = copyIn >= 1;
  const words = aboutIntro.heading.split(" ");
  const inked = ink * words.length;
  return (
    <div
      className="absolute inset-0"
      style={{ transform: `translateY(${(1 - copyIn) * 100}vh)` }}
    >
      {/* Figma 692:60402: 666 wide, 223 down, set 66.94/68.33 — on the right
          now, ending where it started (5 before the right-hand rail). */}
      <h2
        aria-label={aboutIntro.heading}
        className="absolute top-[15.486cqw] left-[39.444%] w-[46.25cqw] font-display text-[4.649cqw] leading-[4.745cqw] normal-case text-strong"
      >
        {words.map((word, i) => (
          <Fragment key={i}>
            <span
              aria-hidden
              className="transition-opacity duration-300"
              style={{ opacity: i < inked ? 1 : 0.22 }}
            >
              {word}
            </span>
            {i < words.length - 1 ? " " : null}
          </Fragment>
        ))}
      </h2>
      {/* Figma 692:60405: 590 wide, 479 down, Inter Medium 20/28, under the
          line's left edge. */}
      <p className="absolute top-[33.264cqw] left-[39.444%] w-[40.972cqw] font-sans text-[1.389cqw] leading-[1.944cqw] font-medium text-muted">
        <Marked text={aboutIntro.body} marks={aboutIntro.marks} on={settled} />
      </p>
    </div>
  );
}

export function AboutReel({ rise }: { rise: number }) {
  // Two turns of the column stacked, the pair sliding up by one and starting
  // over (`card-roll`), so the seam never shows: each turn ends with the gap
  // that comes before the next one's first card.
  const turn = (hidden: boolean) => (
    <div className="flex flex-col gap-[0.556cqw] pb-[0.556cqw]" aria-hidden={hidden || undefined}>
      {reel.map((video) => (
        <ReelCard key={video.src} video={video} />
      ))}
    </div>
  );
  return (
    // Figma 692:60410: 259.68 wide, 8 apart — on the left now, 16 clear of
    // the left-hand rail (which ends at 206), from 40 down to 40 short of the
    // window's foot. It comes up from below as the act opens, ahead of the
    // copy.
    <div
      aria-hidden
      className="absolute top-[2.778cqw] left-[15.417%] h-[calc(100vh-5.556cqw)] w-[18.033cqw] overflow-hidden"
      style={{ transform: `translateY(${(1 - rise) * 100}vh)` }}
    >
      <div className="card-roll" style={{ ["--roll-s" as string]: `${REEL_S}s` }}>
        {turn(false)}
        {turn(true)}
      </div>
      <GroundFade />
    </div>
  );
}

/**
 * The foot of the column going soft into the page: the cards blur more and
 * more towards the bottom edge, in layers each stronger than the last and
 * masked to a shorter stretch, while the page's own ground comes up over
 * them, so they melt away rather than stop at an edge.
 */
const FADE_LAYERS = [
  { blur: 2, from: 0 },
  { blur: 6, from: 35 },
  { blur: 14, from: 65 },
];

function GroundFade() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[32%]">
      {FADE_LAYERS.map(({ blur, from }) => {
        const mask = `linear-gradient(to bottom, transparent ${from}%, #000 ${Math.min(100, from + 35)}%)`;
        return (
          <div
            key={blur}
            className="absolute inset-0"
            style={{
              backdropFilter: `blur(${blur}px)`,
              WebkitBackdropFilter: `blur(${blur}px)`,
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          />
        );
      })}
      {/* Solid ground over the last stretch, so nothing shows at the very edge. */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(240_240_240/0)_0%,rgb(240_240_240/0.6)_45%,var(--color-canvas)_88%)]" />
    </div>
  );
}

/**
 * One flow in the column (Figma 692:60411): 259.68 × 183.7, corners 7.25, on
 * the plates' own #f8f8f8. Its clip is the whole Product Design plate, scaled
 * to the card's width and set 9.6 down, which puts its phone at Figma's size
 * and place.
 */
function ReelCard({ video }: { video: { src: string; small: string; poster: string } }) {
  return (
    <div className="relative aspect-[259.68/183.7] w-full shrink-0 overflow-hidden rounded-[8px] bg-[#f8f8f8] lg:rounded-[0.503cqw]">
      <LoopVideo
        src={video.src}
        small={video.small}
        poster={video.poster}
        className="pointer-events-none absolute top-[5.237%] left-0 aspect-[573.18/374] w-full object-cover"
      />
    </div>
  );
}

/**
 * Text with some of its phrases picked out (Figma 692:60406): navy on a 15%
 * azure ground. The ground is swept in behind each, left to right, as the
 * pink highlighter used to be on the old About copy (`.reveal-mark`): once
 * `on`, a beat apart, and drawn back at once when it goes off again.
 */
export function Marked({ text, marks, on = true }: { text: string; marks: string[]; on?: boolean }) {
  const pattern = new RegExp(`(${marks.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`);
  let n = 0;
  return (
    <>
      {text.split(pattern).map((part, i) => {
        if (!marks.includes(part)) return <Fragment key={i}>{part}</Fragment>;
        const k = n++;
        return (
          <span
            key={i}
            className="rounded-[4px] bg-no-repeat px-[0.14em] text-navy [box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
            style={{
              backgroundImage: "linear-gradient(rgb(51 92 255 / 0.15), rgb(51 92 255 / 0.15))",
              backgroundSize: on ? "100% 100%" : "0% 100%",
              transition: `background-size 1s cubic-bezier(0.22, 1, 0.36, 1) ${on ? 400 + k * 350 : 0}ms`,
            }}
          >
            {part}
          </span>
        );
      })}
    </>
  );
}

/** Below `lg`: the line, the body, and the flows in a row to swipe along. */
export function AboutFlow() {
  const [bodyRef, bodyIn] = useInView<HTMLParagraphElement>("0px 0px -30% 0px");
  return (
    <div>
      <h2 className="font-display text-[32px] leading-[1.02] normal-case text-strong">
        {aboutIntro.heading}
      </h2>
      <p ref={bodyRef} className="mt-6 font-sans text-[16px] leading-[1.45] font-medium text-muted">
        <Marked text={aboutIntro.body} marks={aboutIntro.marks} on={bodyIn} />
      </p>
      <div className="no-scrollbar -mx-4 mt-8 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4">
        {reel.map((video) => (
          <div key={video.src} className="w-[72%] max-w-[320px] shrink-0 snap-start">
            <ReelCard video={video} />
          </div>
        ))}
      </div>
    </div>
  );
}
