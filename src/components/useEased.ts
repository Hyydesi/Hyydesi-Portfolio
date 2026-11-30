"use client";

import { useEffect, useRef, useState } from "react";

/** How much of the way the value closes on its target each frame. */
const FOLLOW = 0.14;

/**
 * A scroll-driven value followed a little behind, so a wheel's steps glide
 * rather than jump: each frame it closes FOLLOW of the way, and it stops
 * asking for frames once it has arrived.
 */
export function useEased(target: number, follow = FOLLOW) {
  const [value, setValue] = useState(target);
  const now = useRef(target);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      now.current = target;
      setValue(target);
      return;
    }
    let frame = 0;
    const tick = () => {
      const gap = target - now.current;
      now.current = Math.abs(gap) < 0.001 ? target : now.current + gap * follow;
      setValue(now.current);
      if (now.current !== target) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, follow]);
  return value;
}
