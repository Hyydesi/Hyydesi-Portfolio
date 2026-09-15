"use client";

import { getImageProps } from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { WorkStory } from "@/data/projects";
import { startGrow } from "./growStore";

/**
 * The way into a project from its plate on Home (Figma 209:20657 → 209:21260).
 *
 * With the mouse on the plate, the pointer becomes a ring (169 on the 1440
 * frame) that counts from 0 to 100 while a white arc runs round it from the
 * top. At 100 the picture dims by a fifth for a beat, and then the plate is
 * handed to GrowLayer, which grows it to fill the window and opens the page.
 *
 * Moving off the plate before then drops the count back to 0. A click or a tap
 * skips the count.
 */

/** From 0 to 100 while the cursor rests on the plate. */
const COUNT_MS = 1400;
/** A beat on the full, dimmed ring before the plate starts to grow. */
const HOLD_MS = 350;

/**
 * Warms the cache with the pictures the project page opens on, at the sizes it
 * will ask for them, so they are there the moment it lands.
 */
function preloadHero(story: WorkStory) {
  const { backdrop, mockup } = story.detail;
  const pictures = [
    { src: backdrop ?? story.hero, sizes: "100vw" },
    ...(mockup ? [{ src: mockup.src, sizes: "63vw" }] : []),
  ];
  for (const { src, sizes } of pictures) {
    const { props } = getImageProps({ src, alt: "", fill: true, sizes });
    const img = new window.Image();
    if (props.sizes) img.sizes = props.sizes;
    if (props.srcSet) img.srcset = props.srcSet;
    img.src = props.src;
  }
}

export function PlateOpener({ story, enabled }: { story: WorkStory; enabled: boolean }) {
  const router = useRouter();
  const href = `/work/${story.slug}`;
  const boxRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const point = useRef({ x: 0, y: 0 });
  const openedRef = useRef(false);
  const preloadedRef = useRef(false);
  const [hovering, setHovering] = useState(false);
  const [count, setCount] = useState(0);
  const [opened, setOpened] = useState(false);

  const open = () => {
    const plate = boxRef.current?.parentElement;
    if (!plate || openedRef.current) return;
    openedRef.current = true;
    setOpened(true);
    const rect = plate.getBoundingClientRect();
    const layer = plate.querySelector<HTMLElement>("[data-overhang]")?.getBoundingClientRect();
    startGrow({
      story,
      rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
      layer: layer
        ? { top: (layer.top - rect.top) / rect.height, height: layer.height / rect.height }
        : { top: 0, height: 1 },
    });
  };

  // A plate scrolled out of play can't be left hovering.
  useEffect(() => {
    if (!enabled) setHovering(false);
  }, [enabled]);

  // The count. It starts from nothing every time the cursor comes back, and
  // once it is full the picture dims for a beat before the plate grows — leave
  // during that beat and it never does.
  useEffect(() => {
    if (!hovering || opened) return;
    router.prefetch(href);
    if (!preloadedRef.current) {
      preloadedRef.current = true;
      preloadHero(story);
    }
    let frame = 0;
    let hold = 0;
    let last = 0;
    let progress = 0;
    const tick = (now: number) => {
      progress = Math.min(100, progress + (last ? ((now - last) / COUNT_MS) * 100 : 0));
      last = now;
      setCount(Math.floor(progress));
      if (progress < 100) frame = requestAnimationFrame(tick);
      else hold = window.setTimeout(open, HOLD_MS);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(hold);
      if (!openedRef.current) setCount(0);
    };
    // `open` is left out of the list: it only reads refs.
  }, [hovering, opened, href, router, story]);

  const follow = (x: number, y: number) => {
    point.current = { x, y };
    const cursor = cursorRef.current;
    if (cursor) cursor.style.translate = `${x}px ${y}px`;
  };

  return (
    <>
      <div
        ref={boxRef}
        className={`absolute inset-0 ${hovering ? "cursor-none" : "cursor-pointer"}`}
        style={{ pointerEvents: enabled && !opened ? "auto" : "none" }}
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse") return;
          follow(event.clientX, event.clientY);
          setHovering(true);
        }}
        onPointerMove={(event) => follow(event.clientX, event.clientY)}
        onPointerLeave={() => setHovering(false)}
        onClick={open}
      >
        {/* Figma 209:21367 — a fifth of black over the picture once the count is full. */}
        <div
          aria-hidden
          className="absolute inset-0 bg-black/20 transition-opacity duration-500"
          style={{ opacity: count >= 100 ? 1 : 0 }}
        />
      </div>

      {hovering && !opened
        ? createPortal(
            // Figma 209:20695 — the ring, the count and "View project".
            <div
              ref={cursorRef}
              aria-hidden
              className="pointer-events-none fixed top-0 left-0 z-[65] size-[max(11.736vw,120px)]"
              style={{ translate: `${point.current.x}px ${point.current.y}px` }}
            >
              {/* The outer box is moved to the pointer; this centres the ring on it. */}
              <div className="relative size-full -translate-x-1/2 -translate-y-1/2">
                <svg viewBox="0 0 169 169" className="absolute inset-0 size-full -rotate-90">
                  <circle cx="84.5" cy="84.5" r="83.5" fill="none" stroke="rgb(255 255 255 / 0.4)" strokeWidth="2" />
                  <circle
                    cx="84.5"
                    cy="84.5"
                    r="83.5"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2"
                    pathLength={100}
                    strokeDasharray="100"
                    strokeDashoffset={100 - count}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-[0.278vw] font-mono font-bold text-white uppercase">
                  <span className="text-[max(1.667vw,18px)] leading-normal tabular-nums">{count}</span>
                  <span className="text-[max(0.972vw,11px)] leading-normal whitespace-nowrap">
                    View project
                  </span>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
