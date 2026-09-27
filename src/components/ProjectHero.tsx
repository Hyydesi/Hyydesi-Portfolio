import Image from "next/image";
import type { WorkStory } from "@/data/projects";

export type HeroFrame = "plate" | "page";

/**
 * Where a project's art sits in each frame it is drawn in, as percentages of
 * that frame: the device by its centre and width, the photograph by the height
 * of its box, which is anchored to the top and covered.
 *
 * Figma draws both. The plate is the 750×504 artwork its 420-tall window on
 * Home drifts over (175:10187): the device 611 wide, centred 70 right of and
 * 44 below the middle, the photograph filling it. The page is 1440×750
 * (209:20815): the device 898 wide, centred 130 right and 69 down, the
 * photograph laid 968 tall from the top.
 *
 * GrowLayer runs every one of these numbers from the plate's to the page's as
 * the plate grows, so the device and the photograph travel together.
 */
export const HERO_FRAMES = {
  plate: { cx: 59.284, cy: 58.69, w: 81.486, backdropH: 100 },
  page: { cx: 59.028, cy: 59.2, w: 62.361, backdropH: 129.115 },
} as const;

/**
 * The art itself: the photograph, a fifth of black over it on the page (none
 * on the plate), and the device standing in front. A project without separate
 * layers is just its flattened plate picture.
 *
 * The pictures are always asked for at the page's sizes, so the plate growing
 * into the page and the page itself load the very same files.
 */
export function HeroArt({
  story,
  frame,
  priority = false,
}: {
  story: WorkStory;
  frame: HeroFrame;
  priority?: boolean;
}) {
  const g = HERO_FRAMES[frame];
  const { backdrop, mockup } = story.detail;
  const layered = Boolean(backdrop && mockup);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div
        data-art-backdrop
        className="absolute inset-x-0 top-0"
        style={{ height: layered ? `${g.backdropH}%` : "100%" }}
      >
        <Image
          src={backdrop ?? story.hero}
          alt=""
          fill
          priority={priority}
          sizes="100vw"
          quality={90}
          className="object-cover"
        />
      </div>
      <div
        data-art-shade
        className="absolute inset-0 bg-black/20"
        style={{ opacity: frame === "page" ? 1 : 0 }}
      />
      {layered && mockup ? (
        <div
          data-art-mockup
          className="absolute"
          style={{
            left: `${g.cx}%`,
            top: `${g.cy}%`,
            width: `${g.w}%`,
            aspectRatio: `${mockup.width} / ${mockup.height}`,
            translate: "-50% -50%",
          }}
        >
          <Image
            src={mockup.src}
            alt=""
            fill
            priority={priority}
            sizes="63vw"
            quality={90}
            className="object-contain"
          />
        </div>
      ) : null}
    </div>
  );
}

/** The page's hero (Figma 209:20815), filling whatever positioned box it is in. */
export function ProjectHero({ story, priority = false }: { story: WorkStory; priority?: boolean }) {
  return (
    <div aria-hidden data-project-hero className="absolute inset-0">
      <HeroArt story={story} frame="page" priority={priority} />
    </div>
  );
}
