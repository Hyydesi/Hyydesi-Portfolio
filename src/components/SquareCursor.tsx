"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** How much of the way to the pointer the cursor closes each frame. */
const FOLLOW = 0.25;

/**
 * A cursor for a control that has a state to tell, after quynh.moe's: a small
 * navy square in place of the arrow, and beside it, in mono caps, its label —
 * for the sound, what a press will do. Over the navy footer both go white. It follows the pointer a touch behind, grows in
 * from nothing as the pointer arrives and shrinks away as it leaves.
 *
 * Drawn on the page's body, since the nav it sits over is moved with
 * transforms, which would carry anything fixed inside it along.
 */
export function SquareCursor({ shown, label }: { shown: boolean; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [body, setBody] = useState<HTMLElement | null>(null);

  useEffect(() => setBody(document.body), []);

  useEffect(() => {
    if (!shown) {
      setSeen(false);
      return;
    }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target: { x: number; y: number } | null = null;
    let at = { x: 0, y: 0 };
    let frame = 0;
    const draw = () => {
      if (target) {
        at = still ? target : { x: at.x + (target.x - at.x) * FOLLOW, y: at.y + (target.y - at.y) * FOLLOW };
        ref.current?.style.setProperty("translate", `${at.x}px ${at.y}px`);
      }
      frame = requestAnimationFrame(draw);
    };
    const onMove = (e: PointerEvent) => {
      if (!target) at = { x: e.clientX, y: e.clientY };
      target = { x: e.clientX, y: e.clientY };
      setSeen(true);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    frame = requestAnimationFrame(draw);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [shown]);

  if (!body) return null;
  const on = shown && seen;
  return createPortal(
    <div ref={ref} aria-hidden className="pointer-events-none fixed top-0 left-0 z-[70]">
      {/* Sat just above the pointer's tip, so it reads over the control
          rather than across it. */}
      <div className="flex -translate-x-2 -translate-y-[calc(100%+6px)] items-center gap-2">
        <span
          data-square-cursor-mark
          className="block size-4 bg-navy transition-[scale,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ scale: on ? "1" : "0" }}
        />
        <span
          data-square-cursor-label
          className="font-mono text-[14px] leading-none font-medium text-strong uppercase transition-[opacity,color] duration-200"
          style={{ opacity: on ? 1 : 0 }}
        >
          {label}
        </span>
      </div>
    </div>,
    body,
  );
}
