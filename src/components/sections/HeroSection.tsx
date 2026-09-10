import Image from "next/image";
import { CreatedToCreate } from "@/components/CreatedToCreate";
import { ScatterNotes } from "@/components/ScatterNotes";
import { Wordmark as WordmarkType } from "@/components/Wordmark";
import { heroBio, site } from "@/data/site";

/**
 * Home (Figma 143:8968) — a 1440×750 stage: three pieces of artwork over the
 * sand wordmark that runs off the bottom edge. The centre lettering sits
 * still here: the loading screen has just finished drawing it, and writing it
 * a second time the moment that screen lifts would undercut the first.
 *
 * Everything inside the stage is positioned as a percentage of that frame and
 * headline type is sized in `cqw`, so the whole composition scales with the
 * viewport instead of snapping at breakpoints. Below `lg` the stage would
 * collapse to a strip, so the same pieces stack in normal flow instead.
 */

function Sharpness() {
  return (
    <Image
      src="/assets/hero-sharpness.png"
      alt=""
      width={1440}
      height={1440}
      priority
      className="pointer-events-none size-full object-cover"
    />
  );
}

/**
 * Container is square-ish and the artwork inside it is rotated 16.53°.
 *
 * Figma puts this at 18% down, but that frame has no bio paragraph; with one
 * the photo's lower third lands on the text. It sits at 8% instead, which is
 * as high as it goes before the ink reaches the nav's menu list. Measured
 * against the rotated artwork's actual ink rather than its bounding box —
 * the box overstates by about 30px at top and bottom, since the corners of a
 * rotated image are empty.
 */
function BirthdayTwentyOne() {
  return (
    <div className="flex size-full items-center justify-center">
      <div className="relative h-[81.663%] w-[79.176%] overflow-hidden rotate-[16.53deg]">
        <Image
          src="/assets/hero-21.png"
          alt=""
          width={675}
          height={1200}
          priority
          className="pointer-events-none absolute top-[-23.42%] left-[-0.02%] h-[166.22%] w-[100.03%] max-w-none"
        />
      </div>
    </div>
  );
}

/**
 * Figma 155:13467 — sits against the right edge, under the birthday photo.
 *
 * On the stage the type is sized in `cqw` rather than pixels, like the
 * wordmark: the column is a percentage of the frame, so a fixed 16px would
 * wrap onto more lines as the viewport narrows and the block would grow down
 * into the wordmark. In `cqw` the line count is fixed and the block keeps its
 * proportions — 1.111cqw and 1.25 leading resolve to Figma's 16/20 at 1440.
 */
function Bio() {
  return (
    <p
      className="intro-fade w-full max-w-[520px] font-sans text-[16px] leading-[20px] text-ink lg:absolute lg:top-[50.53%] lg:left-[79.51%] lg:w-[19.38%] lg:max-w-none lg:text-[1.111cqw] lg:leading-[1.25]"
      style={{ ["--intro-delay" as string]: "520ms" }}
    >
      {heroBio.before}
      <strong className="font-bold text-navy">{heroBio.studio}</strong>
      {heroBio.after}
    </p>
  );
}

/**
 * Figma 143:8971 — Inter Variable Bold, sand at 35%, running off the bottom of
 * the frame. A weight wave travels across it on a loop; see `Wordmark`, which
 * holds the line's width fixed while the weights move.
 *
 * Figma sets 198px and measures the line at 1408, but web Inter sets narrower
 * than Figma's rendering at the same size, so the size here is derived from
 * the width instead: whatever it takes for the uppercase line to span the 1408
 * the design asks for. `Wordmark` anchors the line's width at weight 550 to
 * give the crest room to swing, and the line sets 1.2% narrower there than it
 * does at Bold, so 13.259cqw becomes 13.418cqw to land on the same 1408.
 * `top` is the em-box top rather than Figma's text box top, since this uses
 * `leading-none` where Figma uses normal leading.
 */
function Wordmark({
  className = "",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <WordmarkType
      text={site.name}
      style={style}
      className={`font-sans font-bold whitespace-nowrap text-sand uppercase opacity-35 tracking-[-0.02em] ${className}`}
    />
  );
}

export function HeroSection() {
  return (
    <section id="home" className="relative w-full overflow-hidden">
      {/* One tree, two layouts. The lettering carries ~50KB of path data, so
          rendering a second copy for small screens would double the document
          to serve a branch that is never visible at the same time; instead the
          stage becomes a flex column below `lg`, and the row wrapper collapses
          to `display: contents` above it so its children can be positioned
          against the frame directly. */}
      <div
        className="flex flex-col items-center gap-8 px-4 pt-[160px] pb-10 sm:pt-[280px] lg:block lg:aspect-[1440/750] lg:w-full lg:gap-0 lg:p-0 lg:[container-type:inline-size]"
      >
        <div className="aspect-[589/476] w-full max-w-[520px] lg:[display:contents]">
          <div className="lettering-slot">
            <CreatedToCreate animated={false} />
          </div>
        </div>

        <div className="flex w-full max-w-[520px] items-center justify-between gap-4 lg:[display:contents]">
          <div
            className="intro-fade aspect-square w-[45%] lg:absolute lg:top-[25.2%] lg:left-[11.4583%] lg:h-[39.3333%] lg:w-[20.4861%]"
            style={{ ["--intro-delay" as string]: "120ms" }}
          >
            <Sharpness />
          </div>
          <div
            className="intro-fade aspect-[365/379] w-[45%] lg:absolute lg:top-[8.03%] lg:left-[72.7085%] lg:aspect-auto lg:h-[50.5147%] lg:w-[25.3635%]"
            style={{ ["--intro-delay" as string]: "220ms" }}
          >
            <BirthdayTwentyOne />
          </div>
        </div>

        <Bio />

        <ScatterNotes />

        <Wordmark
          className="intro-fade w-full text-[13.418vw] leading-none lg:absolute lg:top-[73.85%] lg:left-[1.1111%] lg:w-auto lg:text-[13.418cqw]"
          style={{ ["--intro-delay" as string]: "320ms" }}
        />
      </div>
    </section>
  );
}
