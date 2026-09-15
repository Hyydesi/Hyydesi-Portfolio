"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * The project hero's picture drifting as the page scrolls, after the home hero
 * on oharchitecture.com.au — measured off the running site, where the
 * photograph is held at 115% of its frame, climbs more slowly than the page
 * does, and a black wash deepens over it on the way out.
 *
 * Here the hero itself scrolls away (only its words are fixed), so the drift
 * is the picture moving down inside its frame by a share of the distance
 * scrolled: on screen it rises at the remainder of the page's speed. The scale
 * is what keeps its edges from showing while it does.
 *
 * It reads the hero's own box on every scroll frame and writes one transform
 * and one opacity, so nothing re-renders.
 */

/** Exported because the plate growing into the page has to land on it. */
export const HERO_SCALE = 1.15;
/** How much of the scroll the picture gives back — it rises at half speed. */
const DRIFT = 0.5;
/** Extra black over the picture by the time the hero has scrolled away. */
const DARKEN = 0.45;

export function HeroParallax({ children }: { children: ReactNode }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const shade = shadeRef.current;
    const frame = layer?.parentElement;
    if (!layer || !shade || !frame) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let pending = 0;
    const place = () => {
      pending = 0;
      const height = frame.offsetHeight || window.innerHeight;
      const passed = Math.min(Math.max(-frame.getBoundingClientRect().top, 0), height);
      layer.style.transform = `translate3d(0, ${(passed * DRIFT).toFixed(1)}px, 0) scale(${HERO_SCALE})`;
      shade.style.opacity = ((passed / height) * DARKEN).toFixed(3);
    };
    const schedule = () => {
      if (!pending) pending = requestAnimationFrame(place);
    };

    place();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(pending);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div
        ref={layerRef}
        className="absolute inset-0 will-change-transform"
        style={{ transform: `scale(${HERO_SCALE})` }}
      >
        {children}
      </div>
      <div ref={shadeRef} aria-hidden className="absolute inset-0 bg-black" style={{ opacity: 0 }} />
    </div>
  );
}
