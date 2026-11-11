"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** How much of the way to the pointer the pill closes each frame. */
const FOLLOW = 0.22;

/**
 * The cursor over Home's figure: a small sand pill in place of the arrow,
 * built like the loading screen's "Click — to enable sound" (SoundCursor),
 * saying what a press will do. It is drawn on the page's body, since the hero it sits over
 * is moved with transforms, which would carry anything fixed inside it along.
 */
export function DanceCursor({ shown, label }: { shown: boolean; label: string }) {
  const pillRef = useRef<HTMLDivElement>(null);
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
        at = still
          ? target
          : { x: at.x + (target.x - at.x) * FOLLOW, y: at.y + (target.y - at.y) * FOLLOW };
        pillRef.current?.style.setProperty("translate", `${at.x}px ${at.y}px`);
      }
      frame = requestAnimationFrame(draw);
    };
    const onMove = (e: PointerEvent) => {
      // Shown from where the pointer is, not slid in from the corner.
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
  return createPortal(
    <div
      ref={pillRef}
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-[61]"
    >
      <div
        className={`flex -translate-1/2 items-center gap-2.5 rounded-full bg-sand px-4 py-2 font-sans text-[12px] leading-[1.2] font-medium whitespace-nowrap text-strong uppercase transition-[opacity,scale] duration-300 ${
          shown && seen ? "scale-100 opacity-100" : "scale-75 opacity-0"
        }`}
      >
        <span>Click</span>
        <span>—</span>
        <span>{label}</span>
      </div>
    </div>,
    body,
  );
}
