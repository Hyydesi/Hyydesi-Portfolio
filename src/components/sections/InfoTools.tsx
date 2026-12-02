"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { AsciiDecode, AsciiSphere } from "@/components/AsciiArt";
import { PixelBuild } from "@/components/PixelBuild";
import type { Palette } from "@/components/PixelWipe";
import { TypeOn } from "@/components/TypeOn";
import { useIntroSettled } from "@/components/useIntroSettled";
import { useSectionShown } from "@/components/sections/InfoSections";
import { VoxelMark } from "@/components/voxel/VoxelMark";
import { type Tool, tools } from "@/data/site";

/**
 * /info's fourth section (Figma 319:12273): a line on the tools, typed on the
 * first time the section opens, and under it the tools in a grid of white
 * tiles — the number and name at the top, the mark in a voxel render in the
 * middle, and how well and how often along the foot.
 *
 * Each tile starts covered: "Tap to reveal" where its name will be, the lines
 * under it in churning noise, and a turning ball in blue ASCII for its mark.
 * Tapped, the words decode from the noise, left to right, while the ball
 * fades and the mark builds up in its place in fine squares, inside its own
 * outline, flashing blues (PixelBuild). Built, it is a live voxel model
 * (VoxelMark), which turns once round and then floats gently, and lifts
 * higher while the tile is hovered.
 *
 * Every visit starts with the tiles covered again.
 *
 * The grid runs taller than the window, so the section scrolls in its own box,
 * and the wheel anywhere on the page drives it — as the work history does.
 */

const INTRO_AT = 300;
const INTRO_STEP = 14;
const REVEAL_MS = 900;
/** Fine squares: about 5px across the mark. */
const REVEAL_COLUMNS = 40;
const BLUES: Palette = [
  ["#321ae0", 0.4],
  ["#335cff", 0.25],
  ["#ffffff", 0.2],
  ["#c7ccff", 0.15],
];

/** Where the grid sits on the old /info stage: its own scrolling box beside the profile. */
const STAGE_BOX =
  "max-lg:order-5 lg:absolute lg:top-[5.139cqw] lg:bottom-0 lg:left-[24.236%] lg:w-[73.125%] lg:overflow-y-auto lg:overscroll-contain";

export function InfoTools({
  className = STAGE_BOX,
  wheel = true,
}: {
  /** The grid's place; in the page's own flow, nothing but its width. */
  className?: string;
  /** Whether the wheel anywhere on the page scrolls the grid's box. */
  wheel?: boolean;
} = {}) {
  const shown = useSectionShown();
  const settled = useIntroSettled();
  const boxRef = useRef<HTMLDivElement>(null);
  // The wheel anywhere on the page scrolls the grid while this section is open.
  useEffect(() => {
    const box = boxRef.current;
    if (!box || !wheel) return;
    const stage = window.matchMedia("(min-width: 64rem)");
    const onWheel = (event: WheelEvent) => {
      if (!stage.matches || box.contains(event.target as Node) || box.closest("[inert]")) return;
      box.scrollBy({ top: event.deltaY });
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, [wheel]);

  return (
    <div
      ref={boxRef}
      data-section-scroll=""
      className={`no-scrollbar ${className}`}
    >
      <div className="flex flex-col gap-10 lg:gap-[4.167cqw] lg:pt-[1.458cqw] lg:pb-[8.333cqw]">
        <p
          data-typing={shown && settled ? "" : undefined}
          style={{ "--enter": `${INTRO_AT}ms` } as CSSProperties}
          className="font-sans text-[24px] leading-[1.35] font-medium tracking-[-0.02em] text-graphite lg:w-[89.216%] lg:indent-[7.083cqw] lg:text-[2.222cqw]"
        >
          <TypeOn text={tools.intro} step={INTRO_STEP} />
        </p>

        <ul className="grid grid-cols-2 gap-px sm:grid-cols-3 lg:grid-cols-4 lg:gap-[0.094cqw]">
          {tools.items.map((tool, i) => (
            <ToolTile
              key={tool.slug}
              tool={tool}
              number={String(i + 1).padStart(2, "0")}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

const SMALL = "font-mono uppercase tracking-[0.02em]";

function ToolTile({ tool, number }: { tool: Tool; number: string }) {
  const [tapped, setTapped] = useState(false);
  // The mark's build, 0 → 1.
  const [progress, setProgress] = useState(0);
  const [hovered, setHovered] = useState(false);
  const frame = useRef(0);
  const opened = tapped;
  const building = tapped && progress < 1;

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const open = () => {
    if (opened) return;
    setTapped(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setProgress(1);
      return;
    }
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      const t = Math.min(1, (now - began) / REVEAL_MS);
      // Gathers pace and settles, as the page's other pixel runs do.
      setProgress(t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  return (
    <li
      className="relative aspect-square overflow-hidden bg-white"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="absolute inset-0 flex flex-col justify-between p-2.5 text-left lg:p-[0.749cqw]">
        <p className={`${SMALL} flex flex-col gap-0.5 text-[11px] font-bold lg:gap-[0.187cqw] lg:text-[0.749cqw]`}>
          <span className="text-navy">{number}</span>
          <AsciiDecode
            text={tool.name}
            cover="Tap to reveal"
            play={tapped}
            className="text-navy"
            doneClassName="text-graphite"
          />
        </p>

        {/* The mark, 90 tall in the 228 tile: an ASCII ball until revealed,
            then built up in squares, then the live model. */}
        <div className="relative h-[38%] w-full lg:h-[6.25cqw]">
          {/* Hidden — poster and all — until it is built. */}
          <div className={`absolute inset-0 ${!opened || building ? "invisible" : ""}`}>
            <VoxelMark
              slug={tool.slug}
              alt={`${tool.name} mark`}
              active={opened}
              intro={tapped && !building}
              hovered={hovered && opened}
            />
          </div>
          {opened && !building ? null : (
            <div
              className={`absolute inset-0 transition-opacity duration-300 ${tapped ? "opacity-0" : ""}`}
            >
              <AsciiSphere />
            </div>
          )}
          {building ? (
            <PixelBuild
              src={`/assets/tools/${tool.slug}.webp`}
              progress={progress}
              columns={REVEAL_COLUMNS}
              palette={BLUES}
            />
          ) : null}
        </div>

        <p className={`${SMALL} flex flex-col gap-0.5 text-[10px] text-grey lg:gap-[0.187cqw] lg:text-[0.656cqw]`}>
          <AsciiDecode text={`${tool.level} level`} play={tapped} className="text-navy/70" doneClassName="" />
          <AsciiDecode text={`Using ${tool.use}`} play={tapped} className="text-navy/70" doneClassName="" />
        </p>
      </div>

      {opened ? null : (
        <button
          type="button"
          onClick={open}
          aria-label={`Reveal tool ${number}`}
          className="absolute inset-0"
        />
      )}
    </li>
  );
}
