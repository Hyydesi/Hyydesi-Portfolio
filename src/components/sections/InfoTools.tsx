"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { AsciiImage, AsciiText } from "@/components/AsciiArt";
import { type Palette, PixelWipe } from "@/components/PixelWipe";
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
 * Each tile starts covered: its words and the shape of its mark set in blue
 * ASCII, churning, with "Tap to reveal" across the middle. Tapped, the cover
 * breaks up in fine grains, flashing blues as it goes (PixelWipe, run
 * backwards), and leaves the tile itself. What has been revealed is
 * remembered on this browser, so a visitor coming back finds the tiles they
 * opened still open.
 *
 * Revealed, a tile's mark is a live voxel model that floats while the tile
 * is hovered (VoxelMark).
 *
 * The grid runs taller than the window, so the section scrolls in its own box,
 * and the wheel anywhere on the page drives it — as the work history does.
 */

const STORE_KEY = "hyy-tools-revealed";
const INTRO_AT = 300;
const INTRO_STEP = 14;
const REVEAL_MS = 900;
/** Fine grains: about 6px squares on a 228 tile. */
const REVEAL_COLUMNS = 40;
const BLUES: Palette = [
  ["#321ae0", 0.4],
  ["#335cff", 0.25],
  ["#ffffff", 0.2],
  ["#c7ccff", 0.15],
];

function readRevealed() {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem(STORE_KEY) ?? "[]"));
  } catch {
    return new Set<string>();
  }
}

function saveRevealed(revealed: Set<string>) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify([...revealed]));
  } catch {}
}

export function InfoTools() {
  const shown = useSectionShown();
  const settled = useIntroSettled();
  const boxRef = useRef<HTMLDivElement>(null);
  // Covered on the server and on first paint; the visitor's own record comes in after.
  const [revealed, setRevealed] = useState<Set<string>>(() => new Set());

  useEffect(() => setRevealed(readRevealed()), []);

  // The wheel anywhere on the page scrolls the grid while this section is open.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const stage = window.matchMedia("(min-width: 64rem)");
    const onWheel = (event: WheelEvent) => {
      if (!stage.matches || box.contains(event.target as Node) || box.closest("[inert]")) return;
      box.scrollBy({ top: event.deltaY });
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, []);

  const reveal = (slug: string) =>
    setRevealed((current) => {
      const next = new Set(current).add(slug);
      saveRevealed(next);
      return next;
    });

  return (
    <div
      ref={boxRef}
      data-section-scroll=""
      className="no-scrollbar max-lg:order-5 lg:absolute lg:top-[5.139cqw] lg:bottom-0 lg:left-[32.917%] lg:w-[63.75%] lg:overflow-y-auto lg:overscroll-contain"
    >
      <div className="flex flex-col gap-10 lg:gap-[4.167cqw] lg:pt-[1.458cqw] lg:pb-[8.333cqw]">
        <p
          data-typing={shown && settled ? "" : undefined}
          style={{ "--enter": `${INTRO_AT}ms` } as CSSProperties}
          className="font-sans text-[24px] leading-[1.2] font-medium tracking-[-0.02em] text-graphite lg:w-[89.216%] lg:indent-[7.083cqw] lg:text-[2.222cqw]"
        >
          <TypeOn text={tools.intro} step={INTRO_STEP} />
        </p>

        <ul className="grid grid-cols-2 gap-px sm:grid-cols-3 lg:grid-cols-4 lg:gap-[0.094cqw]">
          {tools.items.map((tool, i) => (
            <ToolTile
              key={tool.slug}
              tool={tool}
              number={String(i + 1).padStart(2, "0")}
              covered={!revealed.has(tool.slug)}
              onReveal={() => reveal(tool.slug)}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}

const SMALL = "font-mono uppercase tracking-[0.02em]";

function ToolTile({
  tool,
  number,
  covered,
  onReveal,
}: {
  tool: Tool;
  number: string;
  covered: boolean;
  onReveal: () => void;
}) {
  // The cover's run, 0 → 1; null while it sits whole.
  const [progress, setProgress] = useState<number | null>(null);
  const [hovered, setHovered] = useState(false);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const open = () => {
    if (progress !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onReveal();
      return;
    }
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      const t = Math.min(1, (now - began) / REVEAL_MS);
      // Gathers pace and settles, as the page's other pixel runs do.
      setProgress(t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
      if (t < 1) frame.current = requestAnimationFrame(step);
      else onReveal();
    };
    frame.current = requestAnimationFrame(step);
  };

  return (
    <li
      className="relative aspect-square overflow-hidden bg-white"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <TileLayout
        hidden={covered}
        number={number}
        name={tool.name}
        level={`${tool.level} level`}
        use={`Using ${tool.use}`}
        mark={
          <VoxelMark
            slug={tool.slug}
            alt={`${tool.name} mark`}
            active={!covered}
            hovered={hovered && !covered}
          />
        }
      />

      {covered ? (
        <PixelWipe reverse progress={progress ?? 0} columns={REVEAL_COLUMNS} palette={BLUES}>
          <button
            type="button"
            onClick={open}
            aria-label={`Reveal tool ${number}`}
            className="absolute inset-0 bg-white"
          >
            <TileLayout
              hidden
              number={number}
              name={<AsciiText text={tool.name} className="text-navy" />}
              level={<AsciiText text={`${tool.level} level`} className="text-navy/70" />}
              use={<AsciiText text={`Using ${tool.use}`} className="text-navy/70" />}
              mark={<AsciiImage src={`/assets/tools/${tool.slug}.webp`} />}
            />
            <span
              className={`${SMALL} absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-2 py-1 text-[11px] font-bold whitespace-nowrap text-navy shadow-[0_0_0_1px_rgb(50_26_224_/_0.25)] lg:px-[0.556cqw] lg:py-[0.278cqw] lg:text-[0.749cqw]`}
            >
              Tap to reveal
            </span>
          </button>
        </PixelWipe>
      ) : null}
    </li>
  );
}

/**
 * A tile's parts in their places: the number and name at the top, the mark
 * in the middle — 90 tall in the 228 tile — and the level and use along the
 * foot. The tile and its cover share it, so the ASCII sits where the words
 * and the mark will.
 */
function TileLayout({
  hidden,
  number,
  name,
  level,
  use,
  mark,
}: {
  hidden?: boolean;
  number: string;
  name: ReactNode;
  level: ReactNode;
  use: ReactNode;
  mark: ReactNode;
}) {
  return (
    <div
      aria-hidden={hidden || undefined}
      className="absolute inset-0 flex flex-col justify-between p-2.5 text-left lg:p-[0.749cqw]"
    >
      <p className={`${SMALL} flex flex-col gap-0.5 text-[11px] font-bold lg:gap-[0.187cqw] lg:text-[0.749cqw]`}>
        <span className="text-navy">{number}</span>
        <span className="text-graphite">{name}</span>
      </p>
      <div className="relative h-[38%] w-full lg:h-[6.25cqw]">{mark}</div>
      <p
        className={`${SMALL} flex flex-col gap-0.5 text-[10px] text-grey lg:gap-[0.187cqw] lg:text-[0.656cqw]`}
      >
        <span>{level}</span>
        <span>{use}</span>
      </p>
    </div>
  );
}
