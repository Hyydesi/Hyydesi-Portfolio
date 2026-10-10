"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { type Model, voxelStage } from "./voxelStage";

/**
 * A tool's mark as a live voxel model. At rest it sits as its poster does —
 * the poster is the same model rendered offline, shown until the 3D is in,
 * so nothing jumps when it takes over. Hovered, it lifts off and floats: it
 * rises, bobs gently, and turns a little from side to side, its shadow
 * shrinking and fading on the ground beneath it. Let go, it settles back.
 *
 * The 3D is only fetched once `active` (its tile has been revealed). Drawn on
 * demand — once at rest, then every frame only while floating or settling —
 * through the page's one shared renderer (voxelStage).
 *
 * It fills its positioned parent; the canvas reaches past it upward and to
 * the sides so the floating model isn't cut off.
 */

/** How far the model rises, and bobs once up, as shares of the box's height. */
const LIFT = 0.1;
const BOB = 0.025;
/** How far it turns to either side while floating, and tips, in degrees. */
const SWAY = 16;
const TIP = 4;
/** How quickly it lifts and settles: the share of the way it closes per second, roughly. */
const EASE = 7;

export function VoxelMark({
  slug,
  alt,
  active,
  hovered,
}: {
  slug: string;
  alt: string;
  active: boolean;
  hovered: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const model = useRef<Model | null>(null);
  const draw = useRef<(lift: number, time: number) => void>(() => {});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const canvas = canvasRef.current;
    const box = canvas?.parentElement;
    if (!canvas || !box) return;

    voxelStage()
      .then(async (stage) => {
        const built = await stage.model(slug);
        if (cancelled) return;
        model.current = built;

        draw.current = (lift, time) => {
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
          const yaw = Math.sin(t * 1.15) * SWAY * lift;
          const pitch = Math.sin(t * 1.7) * TIP * lift;
          const frame = stage.draw(built, Math.round(bh * 1.6), yaw, pitch);
          const crop = built.crop ?? { x: 0, y: 0, w: 1, h: 1 };

          // Contain-fit the cropped frame in the box, as the poster is.
          const sw = crop.w * frame.width;
          const sh = crop.h * frame.height;
          const scale = Math.min(bw / sw, bh / sh);
          const dw = sw * scale;
          const dh = sh * scale;
          const dx = bx + (bw - dw) / 2;
          const rise = (LIFT + Math.sin(t * 2.2) * BOB) * lift * bh;
          const dy = by + (bh - dh) / 2 - rise;

          ctx.clearRect(0, 0, cw, chh);
          // The shadow on the ground under it: smaller and fainter the higher it goes.
          if (lift > 0.001) {
            const sx = bx + bw / 2;
            const sy = by + bh * 0.97;
            const rx = dw * 0.36 * (1 - lift * 0.25);
            const shade = ctx.createRadialGradient(sx, sy, 0, sx, sy, rx);
            shade.addColorStop(0, `rgba(0, 0, 0, ${0.16 * lift * (1 - lift * 0.3)})`);
            shade.addColorStop(1, "rgba(0, 0, 0, 0)");
            ctx.save();
            ctx.translate(sx, sy);
            ctx.scale(1, 0.22);
            ctx.translate(-sx, -sy);
            ctx.fillStyle = shade;
            ctx.beginPath();
            ctx.arc(sx, sy, rx, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          // The whole frame, placed so its rest box lands where the poster's
          // does: turned, the model can reach past that box without being cut.
          ctx.drawImage(
            frame,
            dx - crop.x * frame.width * scale,
            dy - crop.y * frame.height * scale,
            frame.width * scale,
            frame.height * scale,
          );
        };

        draw.current(0, 0);
        setReady(true);
      })
      .catch(() => {
        // No WebGL, or the models didn't load: the poster simply stays.
      });

    const resize = new ResizeObserver(() => draw.current(0, 0));
    resize.observe(box);
    return () => {
      cancelled = true;
      resize.disconnect();
    };
  }, [active, slug]);

  // Lift off while hovered, settle back after; drawn every frame only meanwhile.
  const lift = useRef(0);
  useEffect(() => {
    if (!ready || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!hovered && lift.current === 0) return;
    let frame = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const target = hovered ? 1 : 0;
      lift.current += (target - lift.current) * (1 - Math.exp(-dt * EASE));
      if (!hovered && lift.current < 0.002) {
        lift.current = 0;
        draw.current(0, now);
        return;
      }
      draw.current(lift.current, now);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [hovered, ready]);

  return (
    <>
      <Image
        src={`/assets/tools/${slug}.webp`}
        alt={alt}
        fill
        sizes="(min-width: 64rem) 10vw, 25vw"
        className={`object-contain transition-opacity duration-300 ${ready ? "opacity-0" : ""}`}
      />
      <canvas
        ref={canvasRef}
        aria-hidden
        // A canvas doesn't stretch between its insets as a box does, so it is sized outright.
        className="pointer-events-none absolute -top-[30%] -left-[15%] h-[140%] w-[130%] max-w-none"
      />
    </>
  );
}
