"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useRef } from "react";

/**
 * A picture that drifts inside its frame as the page scrolls — the Work
 * section on itsneat.digital, measured off the running site.
 *
 * There it is a window with a fixed shape and `overflow: hidden`, holding a
 * layer a fifth taller than the window and starting that much higher. Over the
 * whole time the window is on screen the layer slides down by exactly that
 * fifth and lands flush. What drives it is the window's own travel across the
 * viewport:
 *
 *     crossing = (viewportHeight − windowTop) / (viewportHeight + windowHeight)
 *
 * — 0 the instant the window's top edge touches the bottom of the screen, 1 the
 * instant its bottom edge leaves the top. Sampling their page at eleven scroll
 * positions on two different cards, the layer's offset matched
 * `−overhang × (1 − crossing)` to the pixel every time, so that is what this
 * is, save for the narrower active band below.
 *
 * The picture therefore climbs the screen more slowly than the card around it,
 * which is all parallax is.
 *
 * The reference animates the layer's `top`; this animates a transform instead,
 * for the same picture without laying the page out again on every frame.
 */

/** How much taller the layer is than its window, and so how far it travels. */
const OVERHANG = 0.2;

/**
 * Which stretch of that crossing the travel is spent over. A card's first and
 * last moments on screen are spent half off an edge where nobody is reading
 * it, so letting those stretches take their share of the movement only slows
 * down the part you actually watch. Spending the whole distance over the
 * middle three-fifths makes the drift read two-thirds faster without moving
 * the picture any further — which is what matters on a frame this wide and
 * short, where a fifth of its height is a short distance to begin with.
 */
const ACTIVE_FROM = 0.2;
const ACTIVE_TO = 0.8;

/**
 * Every picture on the page shares one scroll listener and one animation
 * frame. Each frame is then a rect read and a transform write per picture.
 */
const layers = new Set<HTMLElement>();
let pending = 0;

/**
 * How many frames to keep measuring for after the last scroll event. Inside a
 * pinned stage the frame a picture sits in is placed by React from that same
 * scroll, and React commits after our own callback has already run — measure
 * only on the event and every picture in there trails the frame by one scroll.
 * Carrying on for a few frames lets the commit land and be picked up.
 */
const FOLLOW_FRAMES = 4;
let following = 0;

function place(layer: HTMLElement) {
  const frame = layer.parentElement;
  if (!frame) return;
  const box = frame.getBoundingClientRect();

  /**
   * A pinned stage clips to its own frame, which is shorter than the window it
   * sits in. A picture's life is therefore the stretch it spends inside that
   * frame, and travel spent outside it is travel nobody sees. Any ancestor
   * marked as bounds stands in for the window here.
   */
  const scope = layer.closest("[data-parallax-bounds]");
  const view = scope
    ? scope.getBoundingClientRect()
    : { bottom: window.innerHeight, height: window.innerHeight };

  const crossing = (view.bottom - box.top) / (view.height + box.height);
  const from = Number(layer.dataset.from);
  const to = Number(layer.dataset.to);
  const p = Math.min(1, Math.max(0, (crossing - from) / (to - from)));
  const overhang = Number(layer.dataset.overhang);
  layer.style.transform = `translate3d(0, ${(p * box.height * overhang).toFixed(2)}px, 0)`;
}

function run() {
  pending = 0;
  for (const layer of layers) place(layer);
  if (following > 0) {
    following -= 1;
    pending = requestAnimationFrame(run);
  }
}

function schedule() {
  following = FOLLOW_FRAMES;
  if (pending === 0) pending = requestAnimationFrame(run);
}

function track(layer: HTMLElement) {
  if (layers.size === 0) {
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
  }
  layers.add(layer);
  place(layer);

  return () => {
    layers.delete(layer);
    if (layers.size === 0) {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (pending) cancelAnimationFrame(pending);
      pending = 0;
    }
  };
}

/**
 * Drops into any positioned, clipping box and fills it. Because the layer
 * stands taller than the box, the picture inside is scaled to cover it and so
 * shows a little less of itself than a still frame would — that head-room is
 * what there is to move through.
 */
export function ParallaxImage({
  src,
  sizes,
  priority = false,
  overhang = OVERHANG,
  band = [ACTIVE_FROM, ACTIVE_TO],
  children,
}: {
  src: string;
  sizes: string;
  priority?: boolean;
  /** How much taller the layer stands than its frame, where the picture allows. */
  overhang?: number;
  /** The stretch of the crossing the travel is spent over. */
  band?: readonly [number, number];
  /** Drawn over the picture, inside the layer, so it drifts with it. */
  children?: ReactNode;
}) {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = layer.current;
    if (!el) return;

    // Someone who has asked for less movement gets the picture at rest, where
    // it sits once the card has finished crossing the screen. A percentage in
    // `translate` is of the layer's own height, not the box's, so the fifth of
    // a box that p = 1 means is a sixth of the layer.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.transform = `translate3d(0, ${(overhang / (1 + overhang)) * 100}%, 0)`;
      return;
    }
    return track(el);
  }, [overhang]);

  return (
    <div
      ref={layer}
      data-overhang={overhang}
      data-from={band[0]}
      data-to={band[1]}
      className="absolute inset-x-0 will-change-transform"
      style={{ top: `${-overhang * 100}%`, height: `${(1 + overhang) * 100}%` }}
    >
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        quality={90}
        priority={priority}
        className="object-cover"
      />
      {children}
    </div>
  );
}
