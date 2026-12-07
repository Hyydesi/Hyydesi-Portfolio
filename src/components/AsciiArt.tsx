"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Words and a ball set in blue ASCII, for something not shown yet: there is
 * something there to read, but not the thing itself.
 *
 * While they wait, both keep a few characters churning on screen and not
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

/** How long a line takes to decode, first letter to last. */
const DECODE_MS = 700;

/**
 * A line of words that waits in noise — or as `cover`, if given — and, once
 * `play` is on, decodes into `text` from left to right, each letter churning
 * until its turn. Set in a monospace face, the noise takes the line's own width.
 *
 * Screen readers get the words once they are there, never the noise.
 */
export function AsciiDecode({
  text,
  cover,
  play,
  className,
  doneClassName = className,
}: {
  text: string;
  cover?: string;
  play: boolean;
  className?: string;
  /** The look once decoded, if not the same as while waiting. */
  doneClassName?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const live = useLive(ref);
  const [shown, setShown] = useState(() => cover ?? scramble(text, 0));
  const [done, setDone] = useState(false);

  // Waiting: noise churns (a cover holds still).
  useEffect(() => {
    if (play || cover !== undefined || !live) return;
    let salt = 1;
    const timer = window.setInterval(() => {
      if (ref.current?.closest("[inert]")) return;
      salt += 1;
      setShown(scramble(text, salt));
    }, TICK_MS * 2);
    return () => window.clearInterval(timer);
  }, [play, cover, live, text]);

  // Decoding.
  useEffect(() => {
    if (!play) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      setDone(true);
      return;
    }
    const began = performance.now();
    let timer = 0;
    const step = () => {
      const settled = Math.floor(((performance.now() - began) / DECODE_MS) * text.length);
      if (settled >= text.length) {
        setShown(text);
        setDone(true);
        return;
      }
      setShown(
        [...text]
          .map((ch, i) =>
            i < settled || ch === " " ? ch : NOISE[Math.floor(Math.random() * NOISE.length)],
          )
          .join(""),
      );
      timer = window.setTimeout(step, 45);
    };
    step();
    return () => window.clearTimeout(timer);
  }, [play, text]);

  return (
    <span ref={ref} className={done ? doneClassName : className}>
      {done ? (
        text
      ) : (
        <>
          <span className="sr-only">{play ? text : cover ?? ""}</span>
          <span aria-hidden>{shown}</span>
        </>
      )}
    </span>
  );
}

/**
 * A ball in ASCII, turning: lit from the upper left, banded like a globe so
 * the turn shows, each cell's character from how dark it is there. It stands
 * in for something not shown yet without giving away its shape. Fitted in its
 * positioned parent, `rows` characters tall.
 */
export function AsciiSphere({
  rows = 18,
  colour = "50, 26, 224",
}: {
  rows?: number;
  /** As `r, g, b`. */
  colour?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useLive(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !box || !ctx) return;
    const mono = getComputedStyle(canvas).getPropertyValue("--font-dinh-tuong").trim() || "sans-serif";
    // Every ball starts at its own point in the turn, so a grid of them isn't in step.
    const offset = Math.random() * Math.PI * 2;
    const light = [-0.5, 0.62, 0.6];
    const norm = Math.hypot(...light);
    const [lx, ly, lz] = light.map((v) => v / norm);

    const paint = (time: number) => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!w || !h) return;
      const ratio = window.devicePixelRatio || 1;
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const ch = h / rows;
      const cw = ch * 0.6;
      const cols = Math.floor(rows / 0.6);
      const ox = (w - cols * cw) / 2;
      ctx.font = `600 ${ch}px ${mono}`;
      ctx.textBaseline = "top";
      ctx.textAlign = "center";
      const turn = offset + time / 1400;
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          // -1..1 across the ball, y up; cells are 0.6 as wide as tall, so x is stretched to match.
          const x = ((col + 0.5) / cols) * 2 - 1;
          const y = 1 - ((row + 0.5) / rows) * 2;
          const r2 = x * x + y * y;
          if (r2 > 0.94) continue;
          const z = Math.sqrt(1 - r2);
          const lit = Math.max(0, x * lx + y * ly + z * lz);
          const longitude = Math.atan2(x, z) + turn;
          const bands = 0.5 + 0.5 * Math.sin(longitude * 4) * Math.cos(Math.asin(y) * 3);
          const dense = Math.min(1, Math.max(0, 1 - (0.2 + 0.6 * lit + 0.25 * bands)));
          const index = Math.min(RAMP.length - 1, Math.floor((0.15 + dense * 0.85) * RAMP.length));
          ctx.fillStyle = `rgba(${colour}, ${0.4 + dense * 0.6})`;
          ctx.fillText(RAMP[index], ox + (col + 0.5) * cw, row * ch);
        }
      }
    };

    paint(0);
    const resize = new ResizeObserver(() => paint(performance.now()));
    resize.observe(box);
    if (!live) return () => resize.disconnect();
    const timer = window.setInterval(() => {
      if (!canvas.closest("[inert]")) paint(performance.now());
    }, 80);
    return () => {
      resize.disconnect();
      window.clearInterval(timer);
    };
  }, [live, rows, colour]);

  return <canvas ref={canvasRef} aria-hidden className="absolute inset-0 size-full" />;
}
