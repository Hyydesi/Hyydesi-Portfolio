"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

/**
 * Pictures set round a sphere that turns on its own, after Motion's gallery
 * sphere: each card faces outward from its place on a golden-angle spiral, so
 * any number of them spread evenly, and the ones round the back dim. A drag
 * spins it, and it eases back to its own pace once let go.
 *
 * Built from CSS 3D, turned a frame at a time by writing transforms straight
 * onto the elements, so nothing re-renders while it spins. With reduced
 * motion asked for it holds still.
 */

/** Degrees a second it turns by itself. */
const SPIN = 40;
/** How far it leans towards the reader, in degrees. */
const TILT = -14;
/** How quickly a flung spin settles back to its own pace, per frame. */
const SETTLE = 0.04;
/** The golden angle, which spaces the cards round evenly. */
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export type SpherePicture = { src: string; width: number; height: number };

export function GallerySphere({
  pictures,
  playing,
  className = "",
}: {
  pictures: SpherePicture[];
  /** Turns only while true. */
  playing: boolean;
  /** Sizes the sphere; the cards scale with it. */
  className?: string;
}) {
  const ballRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Each card's place: a point on the unit sphere, as a turn round the upright
  // and a lean up or down.
  const n = pictures.length;
  const places = pictures.map((_, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const theta = i * GOLDEN;
    const x = Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    return {
      lon: (Math.atan2(x, z) * 180) / Math.PI,
      lat: (Math.asin(y) * 180) / Math.PI,
    };
  });

  useEffect(() => {
    const ball = ballRef.current;
    if (!ball || !playing) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let angle = 0;
    let speed = SPIN;
    let last = performance.now();
    let frame = 0;
    let drag: { x: number; at: number } | null = null;

    const draw = () => {
      ball.style.transform = `rotateX(${TILT}deg) rotateY(${angle}deg)`;
      const turned = new DOMMatrix().rotate(TILT, 0, 0).rotate(0, angle, 0);
      places.forEach((p, i) => {
        const card = cardRefs.current[i];
        if (!card) return;
        // Its depth once turned and tilted: 1 nearest the reader, -1 behind.
        const depth = turned.rotate(0, p.lon, 0).rotate(-p.lat, 0, 0).translate(0, 0, 1).m43;
        card.style.opacity = String(0.25 + 0.75 * ((depth + 1) / 2));
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000;
      last = now;
      if (!drag) {
        speed += (SPIN - speed) * SETTLE;
        angle += speed * dt;
      }
      draw();
      frame = requestAnimationFrame(tick);
    };

    const onDown = (e: PointerEvent) => {
      drag = { x: e.clientX, at: performance.now() };
      ball.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const now = performance.now();
      const dx = e.clientX - drag.x;
      angle += dx * 0.5;
      speed = (dx * 0.5) / Math.max(0.008, (now - drag.at) / 1000);
      drag = { x: e.clientX, at: now };
    };
    const onUp = () => {
      drag = null;
    };

    draw();
    if (!still) frame = requestAnimationFrame(tick);
    const host = ball.parentElement!;
    host.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      cancelAnimationFrame(frame);
      host.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    // The places follow from the pictures, which don't change while it plays.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, n]);

  return (
    <div
      className={`relative cursor-grab touch-none select-none [container-type:inline-size] active:cursor-grabbing ${className}`}
      style={{ perspective: "220cqw" }}
    >
      <div ref={ballRef} className="absolute inset-0 [transform-style:preserve-3d]">
        {pictures.map((picture, i) => {
          const { lon, lat } = places[i];
          // A card a quarter of the sphere wide, as tall as its picture asks,
          // within reason.
          const ratio = Math.min(1.6, Math.max(0.7, picture.width / picture.height));
          const w = 26;
          const h = w / ratio;
          return (
            <div
              key={picture.src}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="absolute top-1/2 left-1/2 overflow-hidden rounded-[0.8cqw] bg-white shadow-[0_1cqw_3cqw_rgb(0_0_0/0.12)]"
              style={{
                width: `${w}cqw`,
                height: `${h}cqw`,
                marginLeft: `${-w / 2}cqw`,
                marginTop: `${-h / 2}cqw`,
                transform: `rotateY(${lon}deg) rotateX(${-lat}deg) translateZ(40cqw)`,
              }}
            >
              <Image src={picture.src} alt="" fill sizes="96px" className="object-cover" draggable={false} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
