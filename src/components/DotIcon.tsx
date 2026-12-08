"use client";

import { useEffect, useRef } from "react";
import type { DotMark } from "@/data/dotIcons";

/**
 * A dot-matrix mark that is lit up rather than shown, after the marks on
 * shortscut.com/about: when `play` turns on, the grid crackles for a moment —
 * dots flashing at random in shades of navy, more of them as it goes — then
 * settles, the ground going back to pale while each of the figure's dots
 * catches in ink, maybe blinks once, and comes to rest in navy. Turned off
 * again, it goes back to its pale grid, ready to play the next time.
 *
 * The dots are SVG circles whose fill is set straight on the element, a short
 * fill transition softening each step, so nothing re-renders while it plays.
 * Under reduced motion the figure simply fades in.
 */

/** How long the crackle lasts, and how often it changes. */
const NOISE_MS = 800;
const TICK_MS = 70;
/** At most this share of the dots is lit in any one tick of the crackle. */
const DENSITY = 0.5;
/** The window the figure's dots catch in, and how long each holds in ink. */
const SETTLE_MS = 400;
const LOCK_MS: [number, number] = [120, 260];
/** The chance a dot blinks once on its way in. */
const BLINK = 0.6;

const GROUND = "#e5e3e1";
const LOCK = "var(--color-ink)";
/** The colour each figure rests in, and the shades its crackle flashes in. */
const TONES = {
  navy: {
    accent: "var(--color-navy)",
    ramp: ["#dcd7fb", "#b6acf6", "#8a7bef", "#5d48e7", "var(--color-navy)", "#2410b0"],
  },
  // The sand of Home's services line.
  sand: {
    accent: "var(--color-sand)",
    ramp: ["#f3e9df", "#e8d6c4", "#ddc4ab", "#d3b394", "#b8956f", "#9a7752"],
  },
  // 957's red, as its highlight elsewhere in the copy.
  red: {
    accent: "#ff3b30",
    ramp: ["#ffd9d6", "#ffaba5", "#ff7a71", "#ff3b30", "#d92a20", "#a81d15"],
  },
};

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const between = (a: number, b: number) => a + Math.random() * (b - a);

export function DotIcon({
  mark,
  play,
  tone = "navy",
  className = "",
}: {
  mark: DotMark;
  play: boolean;
  /** The colour it lights up in. */
  tone?: keyof typeof TONES;
  className?: string;
}) {
  const { accent: ACCENT, ramp: RAMP } = TONES[tone];
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const ground = [...svg.querySelectorAll<SVGCircleElement>("[data-ground]")];
    const lit = [...svg.querySelectorAll<SVGCircleElement>("[data-lit]")];
    const bars = [...svg.querySelectorAll<SVGLineElement>("[data-bar]")];
    const timers: number[] = [];
    const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const fill = (dot: SVGElement, colour: string | null, fade: number) => {
      dot.style.transition = `fill ${fade}ms linear, fill-opacity ${fade}ms linear, stroke-opacity ${fade}ms linear`;
      if (colour) {
        dot.style.fill = colour;
        dot.style.fillOpacity = "1";
      } else dot.style.fillOpacity = "0";
    };

    if (!play) {
      ground.forEach((dot) => fill(dot, GROUND, 0));
      lit.forEach((dot) => fill(dot, null, 0));
      bars.forEach((bar) => (bar.style.strokeOpacity = "0"));
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      lit.forEach((dot) => fill(dot, ACCENT, 250));
      bars.forEach((bar) => {
        bar.style.transition = "stroke-opacity 250ms linear";
        bar.style.strokeOpacity = "1";
      });
      return;
    }

    // The crackle: each tick, every dot is lit in some shade of navy or put
    // out, more of them lit as it nears the end.
    const ticks = Math.round(NOISE_MS / TICK_MS);
    for (let t = 1; t <= ticks; t++) {
      const density = DENSITY * (0.5 + (t / ticks) * 0.5);
      later(t * TICK_MS, () => {
        ground.forEach((dot) => fill(dot, Math.random() < density ? pick(RAMP) : GROUND, 90));
        lit.forEach((dot) => fill(dot, Math.random() < density ? pick(RAMP) : null, 90));
      });
    }

    // Then it settles: the ground goes back to pale, and each of the figure's
    // dots catches in ink, perhaps blinks, and comes to rest in navy.
    const settle = ticks * TICK_MS + 10;
    ground.forEach((dot) => later(settle + between(0, SETTLE_MS / 2), () => fill(dot, GROUND, 140)));
    const home = lit.map((dot) => {
      const d = settle + between(0, SETTLE_MS);
      later(d, () => fill(dot, LOCK, 90));
      if (Math.random() < BLINK) {
        later(d + 50, () => fill(dot, null, 90));
        later(d + 100, () => fill(dot, LOCK, 90));
      }
      const end = d + between(...LOCK_MS);
      later(end, () => fill(dot, ACCENT, 140));
      return end;
    });
    // A stroke joins its two dots once both have come to rest.
    mark.bars.forEach(([x1, y1, x2, y2], i) => {
      const ends = mark.lit
        .map(([x, y], k) => ((x === x1 && y === y1) || (x === x2 && y === y2) ? home[k] : 0))
        .filter(Boolean);
      later(Math.max(settle, ...ends), () => {
        const bar = bars[i];
        if (!bar) return;
        bar.style.transition = "stroke-opacity 140ms linear";
        bar.style.strokeOpacity = "1";
      });
    });

    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [play, mark, ACCENT, RAMP]);

  return (
    <svg ref={ref} viewBox="0 0 1254 1254" aria-hidden className={className}>
      {mark.ground.map(([x, y], i) => (
        <circle key={`g${i}`} data-ground cx={x} cy={y} r={mark.r} style={{ fill: GROUND }} />
      ))}
      {mark.bars.map(([x1, y1, x2, y2], i) => (
        <line
          key={`b${i}`}
          data-bar
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={ACCENT}
          strokeWidth={22}
          style={{ strokeOpacity: 0 }}
        />
      ))}
      {mark.lit.map(([x, y], i) => (
        <circle key={`l${i}`} data-lit cx={x} cy={y} r={mark.rLit} style={{ fill: ACCENT, fillOpacity: 0 }} />
      ))}
    </svg>
  );
}
