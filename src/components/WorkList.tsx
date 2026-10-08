"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { THUMB, type WorkProject } from "@/data/projects";

/**
 * /work in list view (Figma 186:19123) — one 44px row per project: a sand
 * marker and the name, the platforms, the crafts, the year.
 *
 * Hovering a row turns it to white on graphite and floats that project's
 * thumbnail over the crafts column. Figma pins the preview at a fixed spot
 * rather than under the cursor — 851 across the 1162-wide list, centred on the
 * row it belongs to — so it lands in the same place whichever row you are on,
 * and that is what these two numbers are. Each row is the link into its
 * project's page.
 */
const PREVIEW_LEFT = (851 / 1162.354) * 100;
const PREVIEW_WIDTH = (250 / 1162.354) * 100;

/**
 * The four columns are fixed widths spread by `justify-between`, which is how
 * the design's 16/292.8/569.6/1106.4 fall out of 200+200+460+40. Below the
 * width where they all fit the list scrolls sideways rather than crushing the
 * crafts column into an ellipsis — Figma only draws the 1440 frame.
 */
const ROW_MIN = 16 + 200 + 200 + 460 + 40 + 16;

/**
 * The preview stands three times a row's height, so it hangs well outside the
 * band of whichever row raised it. That puts it outside the sideways-scrolling
 * box too, whose `overflow-x` clips both axes — CSS has no visible-on-one-axis
 * — and would shear the top off the first row's preview and the bottom off the
 * last. So it lives beside that box rather than inside it, and the row hands
 * over its own middle to place it.
 */
export function WorkList({ projects }: { projects: WorkProject[] }) {
  const [hover, setHover] = useState<{ index: number; middle: number } | null>(null);

  return (
    <div className="relative mt-5">
      <div className="no-scrollbar overflow-x-auto">
        <ul style={{ minWidth: ROW_MIN }}>
          {projects.map((project, index) => {
            const on = hover?.index === index;
            return (
              <li
                key={project.slug}
                onMouseEnter={(event) =>
                  setHover({
                    index,
                    middle: event.currentTarget.offsetTop + event.currentTarget.offsetHeight / 2,
                  })
                }
                onMouseLeave={() => setHover((cur) => (cur?.index === index ? null : cur))}
                className={[
                  "relative border-t border-grey/30",
                  "font-sans text-[16px] leading-[19px] transition-colors duration-200",
                  on ? "bg-graphite text-white" : "text-strong",
                ].join(" ")}
              >
                <Link
                  href={`/work/${project.slug}`}
                  className="flex items-center justify-between px-4 py-3"
                >
                  <span className="flex w-[200px] shrink-0 items-center gap-3">
                    <span aria-hidden className="size-[8px] shrink-0 bg-sand" />
                    <span className="font-semibold uppercase whitespace-nowrap">
                      {project.listName}
                    </span>
                  </span>
                  <span className="w-[200px] shrink-0">{project.platform}</span>
                  {/* The separator is the design's own full-width middle dot;
                      Inter has no glyph for it, and the fallback is what gives
                      the list its wide spacing between crafts. */}
                  <span className="w-[460px] shrink-0 truncate">{project.craft.join("・")}</span>
                  <span className="w-[40px] shrink-0 uppercase">{project.year}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Sized off the picture's own proportions and simply scaled down to
          the 250 Figma draws it at, so the whole frame is shown rather than a
          250×140 window cut out of it. All five are mounted and stacked, the
          hovered one alone opaque: nothing has to load at the moment you
          arrive on a row, and moving down the list dissolves one into the
          next. The first is the one in flow, and so the one that gives the
          box its height — they are all the same shape. */}
      <div
        aria-hidden
        className="pointer-events-none absolute z-10 -translate-y-1/2"
        style={{
          left: `${PREVIEW_LEFT}%`,
          width: `${PREVIEW_WIDTH}%`,
          top: hover?.middle ?? 0,
        }}
      >
        {projects.map((project, index) => (
          <Image
            key={project.slug}
            src={project.thumb}
            alt=""
            width={THUMB.width}
            height={THUMB.height}
            sizes="22vw"
            quality={90}
            className={[
              "h-auto w-full transition-opacity duration-200",
              index > 0 ? "absolute inset-x-0 top-0" : "",
            ].join(" ")}
            style={{ opacity: hover?.index === index ? 1 : 0 }}
          />
        ))}
      </div>
    </div>
  );
}
