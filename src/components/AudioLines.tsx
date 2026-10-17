"use client";

import { useEffect, useRef } from "react";

/** How often each bar picks a new height while the sound is on, in ms. */
const STEP = 200;
/** The flat line the bars rest on while the sound is off. */
const REST = 0.2;
/** Under reduced motion the bars hold one figure instead of moving. */
const STILL = [0.45, 0.8, 1, 0.65, 0.4];

/**
 * The nav's sound toggle mark, after kprverse.com's: five equal bars that,
 * while the sound is on, each run in a straight line to a new random height
 * every 200ms, and when it goes off fall to a flat line in the same time.
 *
 * The heights are random, so CSS can't hold the keyframes; each step sets the
 * next scale and a linear transition of the same length covers the distance,
 * which lands each bar just as the next target is set. Turning off retargets
 * whatever is mid-flight, so the bars drop from where they are.
 */
export function AudioLines({
  on,
  size = 28,
  className = "",
}: {
  on: boolean;
  size?: number;
  className?: string;
}) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const bars = [...(ref.current?.querySelectorAll("line") ?? [])];
    const set = (scale: (i: number) => number) =>
      bars.forEach((bar, i) => (bar.style.transform = `scaleY(${scale(i)})`));

    if (!on) {
      set(() => REST);
      return;
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      set((i) => STILL[i]);
      return;
    }
    const step = () => set(() => REST + Math.random() * (1 - REST));
    step();
    const id = setInterval(step, STEP);
    return () => clearInterval(id);
  }, [on]);

  return (
    <svg
      ref={ref}
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className={`audio-lines ${className}`}
    >
      {[4, 8, 12, 16, 20].map((x) => (
        <line key={x} x1={x} y1="3" x2={x} y2="21" />
      ))}
    </svg>
  );
}
