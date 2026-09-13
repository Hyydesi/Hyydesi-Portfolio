"use client";

import { TypedLines } from "@/components/TypedLines";
import { scatterClusters } from "@/data/site";

/**
 * The clusters of small mono notes dotted around the hero. Each cluster runs
 * the shared type/erase cycle — see `TypedLines`.
 *
 * The type is sized in `cqw`, not pixels, for the same reason the bio is: the
 * spots they sit in are percentages of the frame, so fixed pixels would stay
 * put while the frame narrowed and the lines would run into the lettering. In
 * `cqw` the geometry is identical at every width — 0.764cqw is 11px at 1440.
 *
 * Below `lg` the hero stacks in flow and there is no frame to place them in,
 * so they drop out entirely rather than landing on the lettering.
 */
export function ScatterNotes() {
  return (
    <div aria-hidden className="pointer-events-none hidden lg:block">
      {scatterClusters.map((cluster) => (
        <div
          key={cluster.lines[0]}
          className="intro-fade absolute font-mono text-[0.764cqw] leading-[1.7] tracking-[0.16em] whitespace-nowrap text-grey uppercase"
          style={{
            left: `${cluster.x}%`,
            top: `${cluster.y}%`,
            ["--intro-delay" as string]: "420ms",
          }}
        >
          <TypedLines lines={cluster.lines} delay={cluster.delay} />
        </div>
      ))}
    </div>
  );
}
