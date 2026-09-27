"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { RevealBlock } from "./Reveal";

/**
 * The wall the logo and illustration pages share, laid like a Pinterest
 * board: columns of plates cut to different heights.
 *
 * Every source is a flattened 2× square (about 754×752); `ratio` is the cut each
 * plate is shown at, taken from the middle of the square. Plates go in, in
 * order, to whichever column is shortest so far, which is what keeps the
 * columns' feet close to level however the cuts fall.
 *
 * Two columns on a phone, three from `lg` (where the filter rail takes the
 * left), four from `xl`, five on very wide screens.
 */
export type MasonryPlate = {
  key: string;
  src: string;
  alt: string;
  /** Width over height of the cut, e.g. 3 / 4. */
  ratio: number;
};

const SOURCE = { width: 754, height: 752 };

/** The gap between plates, as a share of a column's width. */
const GAP = 0.06;

/** Column counts by the smallest viewport width they apply from. */
const COLUMNS: [minWidth: number, count: number, vw: number][] = [
  [1920, 5, 17],
  [1280, 4, 21],
  [1024, 3, 25],
  [0, 2, 50],
];

function useColumnCount() {
  // The server has no window; it lays out for a desktop, and a narrower
  // screen re-deals right after hydrating.
  const [count, setCount] = useState(4);

  useEffect(() => {
    const queries = COLUMNS.map(([min, n]) => ({
      n,
      mq: window.matchMedia(`(min-width: ${min}px)`),
    }));
    const update = () => setCount(queries.find((q) => q.mq.matches)?.n ?? 2);
    update();
    queries.forEach((q) => q.mq.addEventListener("change", update));
    return () => queries.forEach((q) => q.mq.removeEventListener("change", update));
  }, []);

  return count;
}

/** How wide the picture is drawn: a tall cut scales the square up to its height. */
function sizesFor(ratio: number) {
  const k = Math.max(1, 1 / ratio);
  return COLUMNS.map(([min, , vw]) =>
    min > 0 ? `(min-width: ${min}px) ${Math.ceil(vw * k)}vw` : `${Math.ceil(vw * k)}vw`,
  ).join(", ");
}

export function MasonryGrid({ plates }: { plates: MasonryPlate[] }) {
  const count = useColumnCount();

  const columns = useMemo(() => {
    const cols: { plate: MasonryPlate; index: number }[][] = Array.from({ length: count }, () => []);
    const heights = new Array<number>(count).fill(0);
    plates.forEach((plate, index) => {
      const shortest = heights.indexOf(Math.min(...heights));
      cols[shortest].push({ plate, index });
      heights[shortest] += 1 / plate.ratio + GAP;
    });
    return cols;
  }, [plates, count]);

  if (plates.length === 0) {
    return (
      <p className="py-24 font-mono text-[14px] tracking-[0.28px] text-grey uppercase">
        Nothing under those filters yet.
      </p>
    );
  }

  return (
    <div className="mt-5 flex items-start gap-3 sm:gap-4">
      {columns.map((column, c) => (
        <div key={c} className="flex min-w-0 flex-1 flex-col gap-3 sm:gap-4">
          {column.map(({ plate, index }) => (
            <div key={plate.key} className="group">
              <RevealBlock
                className="relative w-full overflow-hidden rounded-[8px] bg-rule/40"
                style={{ aspectRatio: plate.ratio }}
              >
                <Image
                  src={plate.src}
                  alt={plate.alt}
                  width={SOURCE.width}
                  height={SOURCE.height}
                  sizes={sizesFor(plate.ratio)}
                  quality={90}
                  priority={index < count}
                  className="size-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                />
              </RevealBlock>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
