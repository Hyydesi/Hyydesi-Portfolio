"use client";

import { useEffect, useRef } from "react";

/**
 * The compact nav's sound mark (Figma 809:30409, 26 × 24), after quynh.moe's:
 * a single line, one wave of a sine across it. While the sound is on the
 * wave swells up and runs along the line, on and on; turned off it settles
 * back down to a flat line and stops.
 *
 * The wave is drawn as a polyline of a few dozen points, rebuilt each frame
 * from its height and how far it has run; the height eases towards its
 * target, so the swell and the settling are both gentle. It only runs while
 * it is on screen, and under reduced motion it simply shows the still wave
 * or the flat line.
 */

/** The line's span and middle in the mark's 26 × 24 box. */
const FROM = 3;
const TO = 23;
const MID = 12;
/** How tall the wave stands when on, how quickly it gets there, and how fast it runs. */
const SWELL = 4.5;
const EASE = 0.12;
const RUN = 0.07;
const POINTS = 32;

function wave(height: number, phase: number) {
  let d = "";
  for (let i = 0; i <= POINTS; i++) {
    const t = i / POINTS;
    const x = FROM + t * (TO - FROM);
    const y = MID - Math.sin(t * Math.PI * 2 + phase) * height;
    d += `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return d;
}

const FLAT = wave(0, 0);

export function SoundWave({ on, className = "" }: { on: boolean; className?: string }) {
  const pathRef = useRef<SVGPathElement>(null);
  const height = useRef(0);
  const phase = useRef(0);

  useEffect(() => {
    const path = pathRef.current;
    const svg = path?.ownerSVGElement;
    if (!path || !svg) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      path.setAttribute("d", on ? wave(SWELL, 0) : FLAT);
      return;
    }
    let frame = 0;
    const tick = () => {
      height.current += ((on ? SWELL : 0) - height.current) * EASE;
      if (on) phase.current += RUN;
      if (!on && height.current < 0.02) {
        height.current = 0;
        path.setAttribute("d", FLAT);
        frame = 0;
        return;
      }
      path.setAttribute("d", wave(height.current, phase.current));
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      frame = entry?.isIntersecting ? requestAnimationFrame(tick) : 0;
    });
    observer.observe(svg);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [on]);

  return (
    <svg
      viewBox="0 0 26 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`h-6 w-[26px] overflow-visible ${className}`}
    >
      <path ref={pathRef} d={FLAT} />
    </svg>
  );
}
