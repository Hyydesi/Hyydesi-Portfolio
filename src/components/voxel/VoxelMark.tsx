"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { type Model, voxelStage } from "./voxelStage";

/**
 * A tool's mark as a live voxel model.
 *
 * Revealed by a tap (`intro`), it turns once all the way round, then floats
 * gently — a slow bob with its shadow breathing on the ground beneath. One
 * revealed on an earlier visit simply floats. Hovered, it lifts higher and
 * turns a little from side to side, its shadow fading; let go, it settles
 * back into the gentle float.
 *
 * The gentle float is CSS (`voxel-idle` in globals.css), so a page of them
 * costs nothing; the model is only redrawn while it turns or is hovered,
 * through the page's one shared renderer (voxelStage). The poster — the same
 * model rendered offline — shows until the 3D is in, and stays if it never
 * comes, so nothing jumps.
 *
 * The 3D is only fetched once `active`. It fills its positioned parent; the
 * canvas reaches past it upward and to the sides so a lifted model isn't cut.
 */

/** How far a hovered model rises, and bobs once up, as shares of the box's height. */
const LIFT = 0.1;
const BOB = 0.025;
/** How far it turns to either side while hovered, and tips, in degrees. */
const SWAY = 16;
const TIP = 4;
/** How quickly it lifts and settles: roughly the share of the way it closes per second. */
const EASE = 7;
/** The turn on reveal. */
const SPIN_MS = 1400;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function VoxelMark({
  slug,
  alt,
  active,
  intro = false,
  introDelay = 0,
  hovered,
  spinKey = 0,
}: {
  slug: string;
  alt: string;
  active: boolean;
  /** Turn once round on becoming active, `introDelay` ms after. */
  intro?: boolean;
  introDelay?: number;
  hovered: boolean;
  /** Turn once round again each time this changes, once it is in. */
  spinKey?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shadowRef = useRef<HTMLSpanElement>(null);
  const draw = useRef<(lift: number, time: number, turn: number) => void>(() => {});
  const [ready, setReady] = useState(false);
  // When the turn began (ms, performance.now) while it is on, and whether it is over.
  const [spinFrom, setSpinFrom] = useState<number | null>(null);
  const [spun, setSpun] = useState(false);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const canvas = canvasRef.current;
    const box = canvas?.parentElement?.parentElement;
    if (!canvas || !box) return;

    voxelStage()
      .then(async (stage) => {
        const built: Model = await stage.model(slug);
        if (cancelled) return;

        draw.current = (lift, time, turn) => {
          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          const ratio = window.devicePixelRatio || 1;
          const cw = Math.round(canvas.clientWidth * ratio);
          const chh = Math.round(canvas.clientHeight * ratio);
          if (canvas.width !== cw || canvas.height !== chh) {
            canvas.width = cw;
            canvas.height = chh;
          }
          // The box inside the canvas, which reaches past it.
          const bx = -canvas.offsetLeft * ratio;
          const by = -canvas.offsetTop * ratio;
          const bw = box.clientWidth * ratio;
          const bh = box.clientHeight * ratio;
          if (!bw || !bh) return;

          const t = time / 1000;
          const yaw = turn + Math.sin(t * 1.15) * SWAY * lift;
          const pitch = Math.sin(t * 1.7) * TIP * lift;
          const frame = stage.draw(built, Math.round(bh * 1.6), yaw, pitch);
          const crop = built.crop ?? { x: 0, y: 0, w: 1, h: 1 };

          // Contain-fit the rest box in the box, as the poster is, then draw
          // the whole frame there, so a turned model can reach past it.
          const sw = crop.w * frame.width;
          const sh = crop.h * frame.height;
          const scale = Math.min(bw / sw, bh / sh);
          const dx = bx + (bw - sw * scale) / 2;
          const rise = (LIFT + Math.sin(t * 2.2) * BOB) * lift * bh;
          const dy = by + (bh - sh * scale) / 2 - rise;
          ctx.clearRect(0, 0, cw, chh);
          ctx.drawImage(
            frame,
            dx - crop.x * frame.width * scale,
            dy - crop.y * frame.height * scale,
            frame.width * scale,
            frame.height * scale,
          );
          if (shadowRef.current) shadowRef.current.style.opacity = String(1 - lift * 0.6);
        };

        draw.current(0, 0, 0);
        setReady(true);
      })
      .catch(() => {
        // No WebGL, or the models didn't load: the poster simply stays.
        setSpun(true);
      });

    const resize = new ResizeObserver(() => draw.current(0, 0, 0));
    resize.observe(box);
    return () => {
      cancelled = true;
      resize.disconnect();
    };
  }, [active, slug]);

  // The turn on reveal, once the model is in.
  useEffect(() => {
    if (!active || !intro || !ready || spun) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setSpun(true);
      return;
    }
    const timer = window.setTimeout(() => setSpinFrom(performance.now()), introDelay);
    return () => window.clearTimeout(timer);
  }, [active, intro, introDelay, ready, spun]);

  // Another turn on request (a hover on an inline mark), unless one is under way.
  const spinning = useRef(false);
  spinning.current = spinFrom !== null;
  useEffect(() => {
    if (!spinKey || !ready || spinning.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setSpinFrom(performance.now());
  }, [spinKey, ready]);

  // Redrawn every frame only while turning, hovered, or settling from a hover.
  const lift = useRef(0);
  useEffect(() => {
    if (!ready || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!hovered && lift.current === 0 && spinFrom === null) return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      lift.current += ((hovered ? 1 : 0) - lift.current) * (1 - Math.exp(-dt * EASE));
      let turn = 0;
      if (spinFrom !== null) {
        const t = Math.max(0, (now - spinFrom) / SPIN_MS);
        if (t >= 1) {
          setSpinFrom(null);
          setSpun(true);
        } else {
          turn = easeInOut(t) * 360;
        }
      }
      if (!hovered && lift.current < 0.002 && turn === 0) {
        lift.current = 0;
        draw.current(0, now, 0);
        return;
      }
      draw.current(lift.current, now, turn);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [hovered, ready, spinFrom]);

  // The gentle float, once it is shown — after its turn, if it has one.
  const idle = active && (!intro || spun);

  return (
    <>
      {/* Spans, not divs, so a mark can sit in a line of text (InlineTool). */}
      <span
        aria-hidden
        ref={shadowRef}
        className={`voxel-shadow pointer-events-none absolute -bottom-[7%] left-1/2 h-[12%] w-[60%] -translate-x-1/2 transition-opacity duration-300 ${
          idle ? "voxel-idle-shadow" : "invisible"
        }`}
      />
      <span className={`absolute inset-0 block ${idle ? "voxel-idle" : ""}`}>
        <Image
          src={`/assets/tools/${slug}.webp`}
          alt={alt}
          fill
          sizes="(min-width: 64rem) 10vw, 25vw"
          className={`object-contain transition-opacity duration-300 ${ready ? "opacity-0" : ""}`}
        />
        {/* A canvas doesn't stretch between its insets as a box does, so it is sized outright. */}
        <canvas
          ref={canvasRef}
          aria-hidden
          className="pointer-events-none absolute -top-[30%] -left-[15%] h-[140%] w-[130%] max-w-none"
        />
      </span>
    </>
  );
}
