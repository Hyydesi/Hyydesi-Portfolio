"use client";

import { getImageProps } from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { WorkStory } from "@/data/projects";
import { startGrow } from "./growStore";

/**
 * The way into a project from its plate on Home: click and hold.
 *
 * With the mouse on the plate, the pointer becomes a crosshair with a broken
 * ring trailing a little behind it and "Click & hold" underneath. Pressing
 * closes the ring round the pointer, swaps the crosshair for "Hold", brings
 * two arrows in against the ring and runs a white arc round it from the top
 * while the picture darkens. Let go early and the arc drains back; hold until
 * it closes and the plate is handed to GrowLayer, which grows it to fill the
 * window and opens the page.
 *
 * A tap (no mouse) opens the project straight away.
 */

/** How long the button has to be held for the arc to close. */
const HOLD_MS = 1500;
/** Letting go drains the arc this many times faster than it filled. */
const DRAIN = 3;
/** How far the trailing ring closes on the pointer each frame (at 60fps). */
const TRAIL = 0.16;
/** The most the picture darkens by as the arc closes. */
const DIM = 0.45;

/**
 * Warms the cache with the pictures the project page opens on, at the sizes it
 * will ask for them, so they are there the moment it lands.
 */
export function preloadHero(story: WorkStory) {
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
  const dimRef = useRef<HTMLDivElement>(null);
  const aimRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const arcRef = useRef<SVGCircleElement>(null);
  const point = useRef({ x: 0, y: 0 });
  const trail = useRef({ x: 0, y: 0 });
  const progress = useRef(0);
  const pressedRef = useRef(false);
  const pointerType = useRef("mouse");
  const openedRef = useRef(false);
  const preloadedRef = useRef(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);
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

  const press = (down: boolean) => {
    pressedRef.current = down;
    setPressed(down);
  };

  // A plate scrolled out of play can't be left hovering.
  useEffect(() => {
    if (!enabled) {
      setHovering(false);
      press(false);
    }
  }, [enabled]);

  // Letting go anywhere counts, not only over the plate.
  useEffect(() => {
    if (!pressed) return;
    const release = () => press(false);
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
    };
  }, [pressed]);

  // One loop while the cursor is on the plate: the ring trails the pointer,
  // and the arc fills while the button is down and drains once it is up.
  useEffect(() => {
    if (!hovering || opened) return;
    router.prefetch(href);
    if (!preloadedRef.current) {
      preloadedRef.current = true;
      preloadHero(story);
    }
    trail.current = { ...point.current };
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 0;
      last = now;

      const step = pressedRef.current ? dt / HOLD_MS : (-dt / HOLD_MS) * DRAIN;
      progress.current = Math.min(1, Math.max(0, progress.current + step));

      const pull = 1 - Math.pow(1 - (pressedRef.current ? TRAIL * 2 : TRAIL), dt / 16.667);
      trail.current.x += (point.current.x - trail.current.x) * pull;
      trail.current.y += (point.current.y - trail.current.y) * pull;

      const { x, y } = point.current;
      if (aimRef.current) aimRef.current.style.translate = `${x}px ${y}px`;
      if (ringRef.current) ringRef.current.style.translate = `${trail.current.x}px ${trail.current.y}px`;
      if (arcRef.current) arcRef.current.style.strokeDashoffset = `${100 - progress.current * 100}`;
      if (dimRef.current) dimRef.current.style.opacity = `${progress.current * DIM}`;

      if (progress.current >= 1 && pressedRef.current) {
        open();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      if (!openedRef.current) {
        progress.current = 0;
        if (dimRef.current) dimRef.current.style.opacity = "0";
      }
    };
    // `open` is left out of the list: it only reads refs.
  }, [hovering, opened, href, router, story]);

  const follow = (x: number, y: number) => {
    point.current = { x, y };
  };

  return (
    <>
      <div
        ref={boxRef}
        data-sound
        className={`absolute inset-0 select-none ${hovering ? "cursor-none" : "cursor-pointer"}`}
        style={{ pointerEvents: enabled && !opened ? "auto" : "none" }}
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse") return;
          follow(event.clientX, event.clientY);
          setHovering(true);
        }}
        onPointerMove={(event) => follow(event.clientX, event.clientY)}
        onPointerLeave={() => {
          setHovering(false);
          press(false);
        }}
        onPointerDown={(event) => {
          pointerType.current = event.pointerType;
          if (event.pointerType !== "mouse" || event.button !== 0) return;
          event.preventDefault();
          press(true);
        }}
        onClick={() => {
          // With a mouse the way in is to hold; a tap goes straight through.
          if (pointerType.current !== "mouse") open();
        }}
      >
        {/* The picture darkens as the arc closes. */}
        <div ref={dimRef} aria-hidden className="absolute inset-0 bg-black" style={{ opacity: 0 }} />
      </div>

      {hovering && !opened
        ? createPortal(
            <div aria-hidden className="pointer-events-none fixed inset-0 z-[65] font-mono text-white uppercase">
              {/* The crosshair, on the pointer itself. */}
              <div
                ref={aimRef}
                className="absolute top-0 left-0"
                style={{ translate: `${point.current.x}px ${point.current.y}px` }}
              >
                <div
                  className="relative -translate-x-1/2 -translate-y-1/2 transition-[opacity,scale] duration-300 ease-out"
                  style={{ opacity: pressed ? 0 : 1, scale: pressed ? 0.6 : 1 }}
                >
                  <svg viewBox="0 0 64 64" className="size-[max(4.444vw,48px)]" fill="none" stroke="#fff" strokeWidth="1.5">
                    <circle cx="32" cy="32" r="6" />
                    <path d="M0 32H26M38 32H64M32 0V26M32 38V64" />
                  </svg>
                </div>
              </div>

              {/* The ring, trailing the pointer. */}
              <div
                ref={ringRef}
                className="absolute top-0 left-0"
                style={{ translate: `${point.current.x}px ${point.current.y}px` }}
              >
                <div
                  className="relative size-[max(10.417vw,112px)] -translate-x-1/2 -translate-y-1/2 transition-[scale] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ scale: pressed ? 0.86 : 1 }}
                >
                  <svg viewBox="0 0 200 200" className="absolute inset-0 size-full -rotate-90 overflow-visible" fill="none">
                    {/* Broken while waiting, whole while held. */}
                    <circle
                      cx="100"
                      cy="100"
                      r="98"
                      stroke="rgb(255 255 255 / 0.75)"
                      strokeWidth="1.5"
                      pathLength={100}
                      className="transition-[stroke-dasharray,stroke-dashoffset,opacity] duration-500 ease-out"
                      style={{
                        strokeDasharray: pressed ? "50 0" : "40 10",
                        strokeDashoffset: pressed ? 0 : -7,
                        opacity: pressed ? 0.35 : 1,
                      }}
                    />
                    <circle
                      cx="100"
                      cy="100"
                      r="88"
                      stroke="rgb(255 255 255 / 0.25)"
                      strokeWidth="1.5"
                      className="transition-opacity duration-500"
                      style={{ opacity: pressed ? 1 : 0 }}
                    />
                    <circle
                      ref={arcRef}
                      cx="100"
                      cy="100"
                      r="93"
                      stroke="#fff"
                      strokeWidth="4"
                      strokeLinecap="round"
                      pathLength={100}
                      strokeDasharray="100"
                      style={{ strokeDashoffset: 100 - progress.current * 100 }}
                    />
                  </svg>

                  {/* The two arrows: resting inside the ring, then brought in against it. */}
                  {([-1, 1] as const).map((side) => (
                    <span
                      key={side}
                      className="absolute top-1/2 size-0 border-y-[max(0.347vw,4px)] border-y-transparent transition-[translate,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{
                        [side < 0 ? "left" : "right"]: 0,
                        [side < 0 ? "borderLeft" : "borderRight"]: "max(0.556vw, 6px) solid #fff",
                        translate: `${pressed ? side * 180 : side * -120}% -50%`,
                        opacity: pressed ? 1 : 0.45,
                      }}
                    />
                  ))}

                  <span
                    className="absolute inset-0 flex items-center justify-center text-[max(0.972vw,11px)] leading-none tracking-[0.08em] transition-opacity duration-300"
                    style={{ opacity: pressed ? 1 : 0 }}
                  >
                    Hold
                  </span>

                  <span
                    className="absolute top-full left-1/2 mt-[max(0.833vw,9px)] -translate-x-1/2 text-[max(0.903vw,10px)] leading-none tracking-[0.12em] whitespace-nowrap transition-opacity duration-300"
                    style={{ opacity: pressed ? 0 : 1 }}
                  >
                    Click &amp; hold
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
