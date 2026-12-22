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
  const { backdrop, mockup, phoneFit, focus } = story.detail;
  const layered = Boolean(backdrop && mockup);

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* On a phone the frame stands upright, and laid 129% tall the
          photograph's horizon fell off its foot, leaving the device's rock
          floating in an acre of sky. There it is laid at the frame's own
          height, which brings the horizon back up under the rock. */}
      <div
        data-art-backdrop
        className="absolute inset-x-0 top-0 max-md:!h-full"
        style={{ height: layered ? `${g.backdropH}%` : "100%" }}
      >
        {/* Covering a frame narrower than itself, the photograph is drawn by
            the frame's height, not its width — on a phone several times the
            screen's width, 129% of a tall screen at its own landscape ratio,
            with the parallax's lift on top. Asked for by width it came down
            at a fraction of that and was blown up soft, so on anything
            narrower than 2:1 it is asked for by height, which brings the
            original in. */}
        <Image
          src={backdrop ?? story.hero}
          alt=""
          fill
          priority={priority}
          sizes="(max-aspect-ratio: 2/1) 300vh, 100vw"
          quality={90}
          className={`object-cover ${phoneFit ? "max-md:scale-125 max-md:blur-2xl" : ""}`}
          style={focus ? { objectPosition: focus } : undefined}
        />
      </div>
      {/* A wide screen shown whole on a phone, over the blurred cover above. */}
      {phoneFit && backdrop ? (
        <div
          aria-hidden
          className="absolute md:hidden"
          style={{
            ...(phoneFit.top === undefined
              ? { bottom: 0, translate: "-50% 0" }
              : { top: `${phoneFit.top}%`, translate: "-50% -50%" }),
            left: `${phoneFit.x ?? 50}%`,
            width: `${phoneFit.width}%`,
            aspectRatio: phoneFit.ratio,
            // Its edges feathered into the blur, rather than a box laid on it;
            // only the top when it stands on the screen's foot.
            maskImage:
              phoneFit.top === undefined
                ? "linear-gradient(to bottom, transparent, black 18%)"
                : "linear-gradient(to bottom, transparent, black 14%, black 86%, transparent)",
          }}
        >
          <Image
            src={backdrop}
            alt=""
            fill
            sizes={`${phoneFit.width}vw`}
            quality={90}
            className="object-cover"
          />
        </div>
      ) : null}
      <div
        data-art-shade
        className="absolute inset-0 bg-black/20"
        style={{ opacity: frame === "page" ? 1 : 0 }}
      />
      {layered && mockup ? (
        // On a phone the device and its rock are the screen's subject: half
        // as wide again as the screen, the phone a little left of centre and
        // the rock running off the right edge, set in the grass.
        <div
          data-art-mockup
          className="absolute max-md:!top-[58%] max-md:!left-[66%] max-md:!w-[175%] max-md:[mask-image:linear-gradient(to_bottom,black_80%,transparent_97%)]"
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
            sizes="(max-width: 767px) 200vw, 63vw"
            quality={90}
            className="object-contain"
          />
        </div>
      ) : null}
      {/* On a phone or a tablet the paragraph sits over the lower half of the
          picture and the device, so a dark ground rises from the foot under it to keep it
          readable. */}
      {frame === "page" ? (
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-[55%] lg:hidden"
          style={{
            background:
              "linear-gradient(to top, rgb(0 0 0 / 0.72), rgb(0 0 0 / 0.45) 45%, transparent)",
          }}
        />
      ) : null}
    </div>
  );
}

/** The page's hero (Figma 209:20815), filling whatever positioned box it is in. */
export function ProjectHero({
  story,
  priority = false,
}: {
  story: WorkStory;
  priority?: boolean;
}) {
  return (
    <div aria-hidden data-project-hero className="absolute inset-0">
      <HeroArt story={story} frame="page" priority={priority} />
    </div>
  );
}
