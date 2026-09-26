"use client";

import { useEffect, useRef } from "react";

/** The rail: a short track at the middle of the right edge, and its thumb. */
const TRACK_PX = 176;
const THUMB_PX = 48;
/** How long the rail stays up after the page stops moving. */
const LINGER_MS = 900;

/**
 * The page's scrollbar, in place of the browser's (which globals.css hides):
 * a hairline track down the middle of the right edge with a short black
 * thumb that rides it as the page scrolls.
 *
 * It only shows while the page is moving, and fades a moment after it stops;
 * under the pointer or while its thumb is being dragged it stays. The thumb
 * can be dragged, and a press on the track sends the page there. On a page
 * that doesn't scroll it never shows at all.
 *
 * Over the navy footer the nav goes white (`data-nav-tone`), and so does this.
 *
 * Everything is written straight onto the elements from the scroll listener,
 * so scrolling never re-renders anything.
 */
export function ScrollRail() {
  const railRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rail = railRef.current;
    const thumb = thumbRef.current;
    if (!rail || !thumb) return;

    let frame = 0;
    let hideTimer = 0;
    let hovered = false;
    let dragging = false;

    const range = () => document.documentElement.scrollHeight - window.innerHeight;

    const place = () => {
      frame = 0;
      const max = range();
      const k = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      thumb.style.transform = `translateY(${(k * (TRACK_PX - THUMB_PX)).toFixed(1)}px)`;
    };

    const show = () => {
      if (range() <= 1) return;
      rail.dataset.shown = "";
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(hide, LINGER_MS);
    };
    const hide = () => {
      if (hovered || dragging) return;
      delete rail.dataset.shown;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(place);
      show();
    };

    /** Scroll so the thumb's middle sits at `y` on the track. */
    const seek = (y: number) => {
      const top = rail.getBoundingClientRect().top;
      const k = (y - top - THUMB_PX / 2) / (TRACK_PX - THUMB_PX);
      window.scrollTo({ top: Math.min(1, Math.max(0, k)) * range(), behavior: "instant" });
    };

    let grabOffset = 0;
    const onDown = (e: PointerEvent) => {
      e.preventDefault();
      dragging = true;
      rail.setPointerCapture(e.pointerId);
      const box = thumb.getBoundingClientRect();
      const onThumb = e.clientY >= box.top && e.clientY <= box.bottom;
      // Held by the thumb, it keeps the spot it was taken by; pressed on the
      // track, the thumb comes to the press first.
      grabOffset = onThumb ? e.clientY - (box.top + THUMB_PX / 2) : 0;
      if (!onThumb) seek(e.clientY);
      show();
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      seek(e.clientY - grabOffset);
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      rail.releasePointerCapture(e.pointerId);
      show();
    };
    const onEnter = () => {
      hovered = true;
      show();
    };
    const onLeave = () => {
      hovered = false;
      show();
    };

    place();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    rail.addEventListener("pointerdown", onDown);
    rail.addEventListener("pointermove", onMove);
    rail.addEventListener("pointerup", onUp);
    rail.addEventListener("pointercancel", onUp);
    rail.addEventListener("pointerenter", onEnter);
    rail.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(hideTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      rail.removeEventListener("pointerdown", onDown);
      rail.removeEventListener("pointermove", onMove);
      rail.removeEventListener("pointerup", onUp);
      rail.removeEventListener("pointercancel", onUp);
      rail.removeEventListener("pointerenter", onEnter);
      rail.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    // A strip a little wider than the hairline, so it can be caught.
    <div
      ref={railRef}
      aria-hidden
      data-scroll-rail
      className="group fixed top-1/2 right-2 z-[45] flex w-4 -translate-y-1/2 cursor-pointer justify-center opacity-0 transition-opacity duration-500 touch-none select-none pointer-events-none data-[shown]:pointer-events-auto data-[shown]:opacity-100"
      style={{ height: TRACK_PX }}
    >
      <div className="scroll-rail-track absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 rounded-full" />
      <div
        ref={thumbRef}
        className="scroll-rail-thumb absolute top-0 left-1/2 -ml-[2px] w-1 rounded-full"
        style={{ height: THUMB_PX }}
      />
    </div>
  );
}
