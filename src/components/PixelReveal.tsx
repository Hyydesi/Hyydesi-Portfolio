"use client";

import { type ReactNode, useEffect, useState } from "react";
import { PixelWipe } from "./PixelWipe";
import { useIntroSettled } from "./useIntroSettled";

/**
 * A picture that arrives square by square from its top edge down (or, with
 * `from="bottom"`, from its foot up), once the page is clear to enter — PixelWipe played on a clock rather than scrubbed,
 * on a coarser grid so the squares read at the size of a card.
 *
 * It fills its positioned parent, which should carry the size.
 */
export function PixelReveal({
  children,
  delay = 0,
  duration = 1600,
  columns = 14,
  from = "top",
}: {
  children: ReactNode;
  /** In ms after the page is clear. */
  delay?: number;
  duration?: number;
  columns?: number;
  /** The edge the squares come in from. */
  from?: "top" | "bottom";
}) {
  const settled = useIntroSettled();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!settled) return;
    // Someone who has asked for less movement simply gets the picture.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setProgress(1);
      return;
    }
    let frame = 0;
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      const t = Math.min(1, (now - began) / duration);
      // Eased in and out, so the band gathers pace down the card and settles.
      setProgress(t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    const timer = window.setTimeout(() => {
      frame = requestAnimationFrame(step);
    }, delay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [settled, delay, duration]);

  return (
    <PixelWipe progress={progress} from={from} columns={columns}>
      {children}
    </PixelWipe>
  );
}
