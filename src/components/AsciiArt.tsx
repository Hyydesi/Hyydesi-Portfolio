"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Pictures and words set in blue ASCII, for something not shown yet: the
 * shape is there to read, the thing itself is not.
 *
 * Both keep a few characters churning while they are on screen and not
 * inside something inert (a section of /info that isn't open), so they look
 * live without costing much; under reduced motion they hold still.
 */

const RAMP = ".:-=+*#%@";
const NOISE = "abcdefghijklmnopqrstuvwxyz#$&!^*+@%<>/";
const TICK_MS = 140;
/** Of the characters, how many are swapped for noise on each tick. */
const CHURN = 0.08;

function useLive(ref: React.RefObject<Element | null>) {
  const [live, setLive] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting));
    seen.observe(el);
    return () => seen.disconnect();
  }, [ref]);
  return live;
}

/** A stable stand-in for each letter, so the server and the first paint agree. */
function scramble(text: string, salt: number) {
  return [...text]
    .map((ch, i) => (ch === " " ? " " : NOISE[(ch.charCodeAt(0) * 31 + i * 17 + salt * 7) % NOISE.length]))
    .join("");
}

/**
 * A line of words in noise, letter for letter. Set in a monospace face, it
 * takes the line's own width.
 */
export function AsciiText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const live = useLive(ref);
  const [shown, setShown] = useState(() => scramble(text, 0));

  useEffect(() => {
    if (!live) return;
    let salt = 1;
    const timer = window.setInterval(() => {
      if (ref.current?.closest("[inert]")) return;
      salt += 1;
      setShown(scramble(text, salt));
    }, TICK_MS * 2);
    return () => window.clearInterval(timer);
  }, [live, text]);

  return (
    <span ref={ref} aria-hidden className={className}>
      {shown}
    </span>
  );
}

/**
 * A picture redrawn in ASCII: its outline from its transparency, and each
 * cell's character from how dark it is there, so a lit face reads light and a
 * side in shadow dense. Fitted inside its positioned parent as `object-fit:
 * contain` would fit the picture, `rows` characters tall.
 */
export function AsciiImage({
  src,
  rows = 18,
  colour = "50, 26, 224",
}: {
  src: string;
  rows?: number;
  /** As `r, g, b`. */
  colour?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useLive(canvasRef);
  // Each cell's character (null where the picture is clear) and how dense it
  // is, and where the grid sits: its offset and a cell's size.
  const cells = useRef<{
    cols: number;
    chars: (string | null)[];
    dense: number[];
    ox: number;
    oy: number;
    cw: number;
    ch: number;
  } | null>(null);
  const [drawn, setDrawn] = useState(0);

  // Sample the picture onto the character grid.
  useEffect(() => {
    const canvas = canvasRef.current;
    const box = canvas?.parentElement;
    if (!canvas || !box) return;
    let cancelled = false;
    const image = new Image();
    image.src = src;

    const sample = () => {
      if (cancelled || !image.naturalWidth) return;
      const w = box.clientWidth;
      const h = box.clientHeight;
      // Not laid out yet; the resize observer comes back once it is.
      if (!w || !h) return;
      const ratio = window.devicePixelRatio || 1;
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      // Contain-fit the picture, then cut it into cells about 0.6 as wide as tall.
      const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
      const dw = image.naturalWidth * scale;
      const dh = image.naturalHeight * scale;
      const cellH = h / rows;
      const cellW = cellH * 0.6;
      const cols = Math.max(1, Math.round(dw / cellW));
      const tall = Math.max(1, Math.round(dh / cellH));
      const probe = document.createElement("canvas");
      probe.width = cols;
      probe.height = tall;
      const pctx = probe.getContext("2d", { willReadFrequently: true });
      if (!pctx) return;
      pctx.drawImage(image, 0, 0, cols, tall);
      const data = pctx.getImageData(0, 0, cols, tall).data;
      // How dark each opaque cell is, stretched over this picture's own range
      // so its light faces and its shadowed sides land at opposite ends of the
      // ramp whatever its colours.
      const dark: (number | null)[] = [];
      for (let i = 0; i < cols * tall; i++) {
        const [r, g, b, a] = [data[i * 4], data[i * 4 + 1], data[i * 4 + 2], data[i * 4 + 3]];
        dark.push(a < 110 ? null : 1 - (0.299 * r + 0.587 * g + 0.114 * b) / 255);
      }
      const opaque = dark.filter((d): d is number => d !== null);
      const low = Math.min(...opaque);
      const span = Math.max(...opaque) - low || 1;
      const chars: (string | null)[] = [];
      const dense: number[] = [];
      for (const d of dark) {
        if (d === null) {
          chars.push(null);
          dense.push(0);
          continue;
        }
        // Kept off the very lightest end, so a one-colour mark still reads solid.
        const t = 0.3 + ((d - low) / span) ** 0.6 * 0.7;
        dense.push(t);
        chars.push(RAMP[Math.min(RAMP.length - 1, Math.floor(t * RAMP.length))]);
      }
      cells.current = {
        cols,
        chars,
        dense,
        ox: (w - cols * cellW) / 2,
        oy: (h - tall * cellH) / 2,
        cw: cellW,
        ch: cellH,
      };
      setDrawn((n) => n + 1);
    };

    image.onload = sample;
    const resize = new ResizeObserver(sample);
    resize.observe(box);
    return () => {
      cancelled = true;
      resize.disconnect();
    };
  }, [src, rows]);

  // Draw it, and keep a few cells churning while it is live.
  useEffect(() => {
    const canvas = canvasRef.current;
    const grid = cells.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !grid || !ctx) return;
    const ratio = window.devicePixelRatio || 1;
    const { ox, oy, cw, ch: chH } = grid;
    const mono = getComputedStyle(canvas).getPropertyValue("--font-jetbrains").trim() || "monospace";

    const paint = (churn: number) => {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.font = `600 ${chH}px ${mono}`;
      ctx.textBaseline = "top";
      ctx.textAlign = "center";
      grid.chars.forEach((ch, i) => {
        if (!ch) return;
        const noisy = churn > 0 && Math.random() < churn;
        ctx.fillStyle = `rgba(${colour}, ${noisy ? 1 : 0.35 + grid.dense[i] * 0.65})`;
        ctx.fillText(
          noisy ? NOISE[Math.floor(Math.random() * NOISE.length)] : ch,
          ox + ((i % grid.cols) + 0.5) * cw,
          oy + Math.floor(i / grid.cols) * chH,
        );
      });
    };

    paint(0);
    if (!live) return;
    const timer = window.setInterval(() => {
      if (!canvas.closest("[inert]")) paint(CHURN);
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [drawn, live, colour]);

  return <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />;
}
