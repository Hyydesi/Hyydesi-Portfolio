"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";

/**
 * A hand-over from one screen to the next by a band of square pixels climbing
 * the window from the bottom edge, after the reference recording (the dark
 * product panel giving way to "Built for the sectors…").
 *
 * The window is cut into a grid of squares. Each one turns over to the next
 * screen at its own moment, set mostly by its height — the bottom rows first —
 * and partly at random, so the line between the two screens is not a line but
 * a ragged band of squares, some turned and some not. Around its moment a
 * square may also flash a solid colour, which is what makes the band read as
 * pixels rather than as holes.
 *
 * The next screen is `children`, laid over whatever is beneath and cut to the
 * squares that have turned. It is driven by `progress`, 0 → 1 — scrubbed off
 * the scroll on Home, so stopping the wheel stops the band where it is, or
 * tweened by a caller that wants it played on a clock instead.
 *
 * It fills its positioned parent, so it works on a box as well as a window,
 * and can run downward from the top edge as well as up from the bottom.
 *
 * `reverse` turns it round: `children` is the screen going away, whole at 0
 * and cut down to the squares that have not turned yet, so whatever lies
 * beneath shows through the band.
 */

/** Squares across the box, by default; the rows follow from its shape. */
const COLUMNS = 48;

/**
 * How much of the run the band's raggedness takes. Over the rest, the band
 * climbs; within this share, a square's own dice decide how early or late in
 * its row it goes.
 */
const SPREAD = 0.42;

/**
 * A square shows a colour for a stretch either side of its turn — longer after
 * than before, so the colours trail behind the band as it climbs — and only
 * so many of the squares do.
 */
const FLASH_BEFORE = 0.05;
const FLASH_AFTER = 0.09;
const FLASH_SHARE = 0.55;

/**
 * Mostly ink, with the navy, white and the faint grey picked out among it —
 * the proportions of black, blue and white in the recording, in the site's
 * own colours.
 */
const PALETTE: Palette = [
  ["#1c1c1c", 0.52],
  ["#321ae0", 0.18],
  ["#ffffff", 0.16],
  ["#c1c1c1", 0.14],
];

/** Colours and their shares of the flashing squares, the shares summing to 1. */
export type Palette = readonly (readonly [string, number])[];

/**
 * The finer, lighter band the site opens on, as the loading screen gives way
 * to Home: twice the squares, flashing the site's navy and greys and no ink.
 * Home's works hand over to the Experiences on the same band.
 */
export const OPENING_COLUMNS = 96;
export const OPENING_PALETTE: Palette = [
  ["#321ae0", 0.4],
  ["#c1c1c1", 0.35],
  ["#f0f0f0", 0.25],
];

/** A stable 0–1 per square and per purpose, so the band is the same each pass. */
function dice(x: number, y: number, salt: number) {
  let h = (x * 374761393 + y * 668265263 + salt * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function colourFor(roll: number, palette: Palette) {
  let sum = 0;
  for (const [colour, share] of palette) {
    sum += share;
    if (roll < sum) return colour;
  }
  return palette[0][0];
}

type Square = { x: number; y: number; turn: number; flash: string | null };

export function PixelWipe({
  progress,
  from = "bottom",
  columns = COLUMNS,
  reverse = false,
  palette = PALETTE,
  children,
}: {
  progress: number;
  /** The edge the band sets off from. */
  from?: "bottom" | "top";
  /** Squares across the box. */
  columns?: number;
  /** Cut `children` away rather than in. */
  reverse?: boolean;
  /** The flashing squares' colours, if not the default. */
  palette?: Palette;
  children: ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() =>
      setSize({ w: el.clientWidth, h: el.clientHeight }),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const grid = useMemo(() => {
    if (!size.w || !size.h) return null;
    const side = size.w / columns;
    const rows = Math.ceil(size.h / side);
    const squares: Square[] = [];
    for (let y = 0; y < rows; y++) {
      // 0 along the row the band sets off from, approaching 1 at the far edge.
      const height = from === "top" ? y / rows : (rows - 1 - y) / rows;
      for (let x = 0; x < columns; x++) {
        squares.push({
          x,
          y,
          turn: height * (1 - SPREAD) + dice(x, y, 1) * SPREAD,
          flash: dice(x, y, 2) < FLASH_SHARE ? colourFor(dice(x, y, 3), palette) : null,
        });
      }
    }
    return { side, rows, squares };
  }, [size, from, columns, palette]);

  /**
   * The next screen's cut: one rectangle per run of turned squares along a
   * row, rather than one per square, which keeps the path a few hundred
   * commands long.
   */
  const clip = useMemo(() => {
    const none = "inset(0 0 100% 0)";
    if (progress <= 0) return reverse ? undefined : none;
    if (progress >= 1) return reverse ? none : undefined;
    // Not measured yet: hold the screen as it stands at 0.
    if (!grid) return reverse ? undefined : none;
    const { side, rows, squares } = grid;
    const parts: string[] = [];
    for (let y = 0; y < rows; y++) {
      let start = -1;
      for (let x = 0; x <= columns; x++) {
        const turned = x < columns && progress > squares[y * columns + x].turn;
        const shown = x < columns && turned !== reverse;
        if (shown && start < 0) start = x;
        if (!shown && start >= 0) {
          // A hair of overlap, so neighbouring runs don't leave a seam.
          const left = start * side;
          const width = (x - start) * side + 0.5;
          parts.push(`M${left} ${y * side}h${width}v${side + 0.5}h${-width}z`);
          start = -1;
        }
      }
    }
    return parts.length ? `path('${parts.join("")}')` : none;
  }, [progress, grid, columns, reverse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !grid) return;
    const ratio = window.devicePixelRatio || 1;
    const w = Math.round(size.w * ratio);
    const h = Math.round(size.h * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);
    if (progress <= 0 || progress >= 1) return;

    const { side, squares } = grid;
    for (const square of squares) {
      if (!square.flash) continue;
      const from = square.turn - FLASH_BEFORE;
      const to = square.turn + FLASH_AFTER;
      if (progress < from || progress > to) continue;
      ctx.fillStyle = square.flash;
      // Snapped to whole pixels so the squares butt up without hairlines.
      const left = Math.floor(square.x * side);
      const top = Math.floor(square.y * side);
      ctx.fillRect(left, top, Math.ceil(side + 0.5), Math.ceil(side + 0.5));
    }
  }, [progress, grid, size]);

  return (
    <div ref={boxRef} className="pointer-events-none absolute inset-0">
      <div
        className="absolute inset-0"
        style={{
          clipPath: clip,
          pointerEvents: (reverse ? progress <= 0 : progress >= 1) ? "auto" : "none",
        }}
      >
        {children}
      </div>
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />
    </div>
  );
}
