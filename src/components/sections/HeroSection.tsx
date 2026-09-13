import { CreatedToCreate } from "@/components/CreatedToCreate";
import { ScatterNotes } from "@/components/ScatterNotes";
import { heroBio } from "@/data/site";

/**
 * Home (Figma 143:8968) — a 1440×750 stage: the lettering in the centre, the
 * bio centred under it, and clusters of typed notes in the spaces
 * around them. The centre lettering sits still here: the loading screen has
 * just finished drawing it, and writing it a second time the moment that
 * screen lifts would undercut the first.
 *
 * Everything inside the stage is positioned as a percentage of that frame and
 * type is sized in `cqw`, so the whole composition scales with the viewport
 * instead of snapping at breakpoints. Below `lg` the stage would collapse to a
 * strip, so the pieces stack in normal flow instead.
 */

/**
 * Figma 155:13467 — centred under the lettering, 711 wide, its middle at 587.
 * It is placed by its top edge (four 28px lines put it at 531) rather than
 * centred with a translate, because the intro's hand-off animates `translate`
 * on this element and would pull it off-centre while it plays.
 *
 * On the stage the type is sized in `cqw` rather than pixels: the column is a
 * percentage of the frame, so a fixed size would wrap onto more lines as the
 * viewport narrows and the block would grow down into the notes below it. In
 * `cqw` the line count is fixed — 1.667cqw on 1.944cqw is Figma's 24/28 at
 * 1440. The body is the text face; the studio name is the display face, in
 * navy.
 */
function Bio() {
  return (
    <p
      className="intro-fade w-full max-w-[520px] text-center font-text text-[18px] leading-[1.2] text-ink lg:absolute lg:top-[70.8%] lg:left-[25.313%] lg:w-[49.375%] lg:max-w-none lg:text-[1.667cqw] lg:leading-[1.944cqw]"
      style={{ ["--intro-delay" as string]: "520ms" }}
    >
      {heroBio.before}
      <strong className="font-display font-bold text-navy">{heroBio.studio}</strong>
      {heroBio.after}
    </p>
  );
}

export function HeroSection() {
  return (
    <section id="home" className="relative w-full overflow-hidden">
      {/* One tree, two layouts. The lettering carries ~50KB of path data, so
          rendering a second copy for small screens would double the document
          to serve a branch that is never visible at the same time; instead the
          stage becomes a flex column below `lg`, and the lettering's wrapper
          collapses to `display: contents` above it so the slot can be
          positioned against the frame directly. */}
      <div
        className="flex flex-col items-center gap-8 px-4 pt-[160px] pb-10 sm:pt-[280px] lg:block lg:aspect-[1440/750] lg:w-full lg:gap-0 lg:p-0 lg:[container-type:inline-size]"
      >
        <div className="aspect-[589/476] w-full max-w-[520px] lg:[display:contents]">
          <div className="lettering-slot">
            <CreatedToCreate animated={false} />
          </div>
        </div>

        <Bio />

        <ScatterNotes />
      </div>
    </section>
  );
}
