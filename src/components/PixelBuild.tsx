"use client";

import { useEffect, useRef } from "react";
import type { Palette } from "./PixelWipe";

/**
 * A picture built up square by square inside its own outline: only the
 * squares the picture covers ever appear, from its foot up with a scatter of
 * chance, some flashing a colour as they land before showing their piece of
 * the picture. At 1 it is the whole picture, placed as `object-fit: contain`
 * would place it, so whatever takes over from it there can line up exactly.
 *
 * Driven by `progress`, 0 → 1. It fills its positioned parent.
 */

/** How much of the run the scatter takes; over the rest, the build climbs. */
const SPREAD = 0.55;
const FLASH = 0.08;
const FLASH_SHARE = 0.5;

function dice(x: number, y: number, salt: number) {
  let h = (x * 374761393 + y * 668265263 + salt * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function pick(roll: number, palette: Palette) {
  let sum = 0;
  for (const [colour, share] of palette) {
    sum += share;
    if (roll < sum) return colour;
  }
  return palette[0][0];
}

type Cell = { x: number; y: number; turn: number; flash: string | null };

export function PixelBuild({
  src,
  progress,
  columns = 40,
  palette,
}: {
  src: string;
  progress: number;
  /** Squares across the box. */
  columns?: number;
  palette: Palette;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // The picture laid out at the canvas's size, and the squares it covers.
  const built = useRef<{ picture: HTMLCanvasElement; side: number; cells: Cell[] } | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const paint = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    const data = built.current;
    if (!canvas || !ctx || !data) return;
    const p = progressRef.current;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const { picture, side, cells } = data;
    for (const cell of cells) {
      if (p < cell.turn) continue;
      const left = Math.floor(cell.x * side);
      const top = Math.floor(cell.y * side);
      const size = Math.ceil(side + 0.5);
      if (cell.flash && p < cell.turn + FLASH) {
        ctx.fillStyle = cell.flash;
        ctx.fillRect(left, top, size, size);
      } else {
        ctx.drawImage(picture, left, top, size, size, left, top, size, size);
      }
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = canvas?.parentElement;
    if (!canvas || !box) return;
    let cancelled = false;
    const image = new Image();
    image.src = src;
    image.onload = () => {
      if (cancelled) return;
      const ratio = window.devicePixelRatio || 1;
      const w = Math.round(box.clientWidth * ratio);
      const h = Math.round(box.clientHeight * ratio);
      if (!w || !h) return;
      canvas.width = w;
      canvas.height = h;

      const picture = document.createElement("canvas");
      picture.width = w;
      picture.height = h;
      const pctx = picture.getContext("2d", { willReadFrequently: true });
      if (!pctx) return;
      const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
      const dw = image.naturalWidth * scale;
      const dh = image.naturalHeight * scale;
      pctx.drawImage(image, (w - dw) / 2, (h - dh) / 2, dw, dh);
      const alpha = pctx.getImageData(0, 0, w, h).data;

      const side = w / columns;
      const rows = Math.ceil(h / side);
      const cells: Cell[] = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) {
          // In the outline if any of a few points across the square is solid.
          let covered = false;
          for (const [fx, fy] of [[0.5, 0.5], [0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]]) {
            const px = Math.min(w - 1, Math.floor((x + fx) * side));
            const py = Math.min(h - 1, Math.floor((y + fy) * side));
            if (alpha[(py * w + px) * 4 + 3] > 40) {
              covered = true;
              break;
            }
          }
          if (!covered) continue;
          const height = (rows - 1 - y) / rows;
          cells.push({
            x,
            y,
            turn: height * (1 - SPREAD - FLASH) + dice(x, y, 1) * SPREAD,
            flash: dice(x, y, 2) < FLASH_SHARE ? pick(dice(x, y, 3), palette) : null,
          });
        }
      }
      built.current = { picture, side, cells };
      paint();
    };
    return () => {
      cancelled = true;
    };
    // `paint` reads everything it needs through refs, so it isn't a dependency.
  }, [src, columns, palette]);

  useEffect(paint, [progress]);

  return <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />;
}
