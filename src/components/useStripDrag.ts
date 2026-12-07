"use client";

import { type PointerEvent as ReactPointerEvent, type RefObject, useEffect, useRef } from "react";

/**
 * A drifting strip taken in hand: dragged sideways with a pointer (mouse or
 * finger), or pushed with a trackpad's sideways swipe. The caller owns the
 * motion (its own clock moves `offset` by `speed`); this only moves `offset`
 * while the strip is held, and on letting go hands the drift the speed of the
 * throw, which the caller's clock then eases back to its own.
 *
 * `move` is called after every change to `offset`: it wraps the strip round
 * and paints it.
 */
export type StripMotion = {
  /** Where the strip sits, in px. */
  offset: RefObject<number>;
  /** In px a second, leftward: the caller's clock takes `speed * dt` off `offset`. */
  speed: RefObject<number>;
  /** Set while a pointer holds the strip; the caller's clock leaves it alone then. */
  dragging: RefObject<boolean>;
};

/** The fastest a throw hands on, in px a second. */
const MAX_THROW = 3000;
/** Let go this long after the last move, the strip is put down rather than thrown. */
const STILL_MS = 80;

export function useStripDrag(
  motion: StripMotion,
  move: () => void,
  target: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  const moveRef = useRef(move);
  useEffect(() => {
    moveRef.current = move;
  });
  const track = useRef({ x: 0, t: 0, v: 0 });

  // A sideways swipe on a trackpad pushes the strip. Taken from the browser
  // (not passive), so it isn't read as the swipe that goes back a page.
  useEffect(() => {
    const el = target.current;
    if (!el || !enabled) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      motion.offset.current -= e.deltaX;
      moveRef.current();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [target, enabled, motion.offset]);

  const end = (e: ReactPointerEvent<HTMLElement>, thrown: boolean) => {
    if (!motion.dragging.current) return;
    motion.dragging.current = false;
    e.currentTarget.removeAttribute("data-dragging");
    const { t, v } = track.current;
    const throwV = thrown && e.timeStamp - t < STILL_MS ? v : 0;
    motion.speed.current = -Math.max(-MAX_THROW, Math.min(MAX_THROW, throwV));
  };

  return {
    onPointerDown(e: ReactPointerEvent<HTMLElement>) {
      if (!enabled || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.setAttribute("data-dragging", "");
      motion.dragging.current = true;
      track.current = { x: e.clientX, t: e.timeStamp, v: 0 };
    },
    onPointerMove(e: ReactPointerEvent<HTMLElement>) {
      if (!motion.dragging.current) return;
      const now = track.current;
      const dx = e.clientX - now.x;
      const dt = Math.max(1, e.timeStamp - now.t);
      // Smoothed a little, so one jittery sample doesn't set the throw.
      track.current = { x: e.clientX, t: e.timeStamp, v: 0.7 * ((dx / dt) * 1000) + 0.3 * now.v };
      motion.offset.current += dx;
      moveRef.current();
    },
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => end(e, true),
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => end(e, false),
    onLostPointerCapture: (e: ReactPointerEvent<HTMLElement>) => end(e, false),
  };
}
