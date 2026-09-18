import Image from "next/image";
import { RevealBlock } from "./Reveal";

/**
 * The three-wide grid of square plates the logo and illustration pages share
 * (Figma 218:21434 / 233:25794): 376px plates 16px apart, each one flattened
 * 2× picture at 754×752, going to two across below `lg` and one below `sm`.
 *
 * The plates don't stagger in on first load the way /work's cards do: there
 * are too many of them, running well past the fold, so each opens on its own
 * as it is scrolled to, in the mask the rails and the plates elsewhere use.
 */
export type Plate = { key: string; src: string; alt: string };

const PLATE = { width: 754, height: 752 };

export function PlateGrid({ plates }: { plates: Plate[] }) {
  if (plates.length === 0) {
    return (
      <p className="py-24 font-mono text-[14px] tracking-[0.28px] text-grey uppercase">
        Nothing under those filters yet.
      </p>
    );
  }

  return (
    <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {plates.map((plate, i) => (
        <RevealBlock key={plate.key} className="relative aspect-square w-full overflow-hidden">
          <Image
            src={plate.src}
            alt={plate.alt}
            width={PLATE.width}
            height={PLATE.height}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 377px"
            priority={i < 3}
            className="size-full object-cover"
          />
        </RevealBlock>
      ))}
    </div>
  );
}
