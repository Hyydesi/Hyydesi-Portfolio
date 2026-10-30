"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isMuted, isWaiting, onMuted } from "./soundStore";

/** How much of the way to the pointer the pill closes each frame. */
const FOLLOW = 0.22;

/** On, but held back by the browser until the reader presses something. */
const held = () => isWaiting() && !isMuted();

/**
 * The cursor while the loading screen plays and the music is still held back
 * (BackgroundMusic): a navy pill, "Click — to enable sound", in place of the
 * arrow. A browser won't let the page sound until the reader presses on it,
 * so this asks for the press; any click does it, and the pill goes as soon as
 * the music is heard. Only where there is a pointer to follow — on a touch
 * screen the first tap starts it anyway.
 *
 * It covers the loading screen, which has nothing of its own to press, so the
 * arrow is hidden under it without reaching into the screen's own markup.
 */
export function SoundCursor() {
  const waiting = useSyncExternalStore(onMuted, held, () => false);
  const [pointer, setPointer] = useState(false);
  const [seen, setSeen] = useState(false);
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPointer(window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  }, []);

  useEffect(() => {
    if (!pointer || !waiting) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let target: { x: number; y: number } | null = null;
    let at = { x: 0, y: 0 };
    let frame = 0;

    const draw = () => {
      if (target) {
        at = still ? target : { x: at.x + (target.x - at.x) * FOLLOW, y: at.y + (target.y - at.y) * FOLLOW };
        pillRef.current?.style.setProperty("translate", `${at.x}px ${at.y}px`);
      }
      frame = requestAnimationFrame(draw);
    };
    const onMove = (e: PointerEvent) => {
      // Shown from where the pointer first is, not slid in from the corner.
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
  }, [pointer, waiting]);

  if (!pointer || !waiting) return null;

  return (
    <div aria-hidden className="fixed inset-0 z-[61] cursor-none">
      <div ref={pillRef} className="pointer-events-none absolute top-0 left-0">
        <div
          className={`flex -translate-1/2 items-center gap-4 rounded-full bg-navy px-6 py-3 font-sans text-[15px] leading-[1.2] whitespace-nowrap text-white uppercase transition-[opacity,scale] duration-300 ${
            seen ? "scale-100 opacity-100" : "scale-75 opacity-0"
          }`}
        >
          <span>Click</span>
          <span>—</span>
          <span>To enable sound</span>
        </div>
      </div>
    </div>
  );
}
