"use client";

import { useEffect, useRef } from "react";

/**
 * Copy that surfaces word by word as it climbs the screen — the "I've
 * directed…" paragraph on artemartemartem.com, measured off the running site.
 *
 * There every word is its own span, and what drives it is nothing but where
 * that word sits in the viewport: it is invisible while it is down near the
 * bottom edge, and fills in as it rises, so the words on one line always
 * share a value and the paragraph reads as lines lighting up one after
 * another. Sampling it mid-scroll, successive lines stood at 0, 0.25, 0.73,
 * 0.93 and 1 — a ramp about half a screen long that eases out as it lands.
 * Nothing is timed: stop scrolling and a half-lit line stays half-lit.
 *
 *     rise = (viewportBottom − wordTop) / viewportHeight
 */

/** The stretch of that rise the fade is spent over. */
const FADE_FROM = 0.06;
const FADE_TO = 0.5;

/**
 * Every block on the page shares one scroll listener and one animation frame,
 * and each frame is then a rect read and an opacity write per word.
 */
const blocks = new Set<HTMLElement>();
let pending = 0;

/**
 * How many frames to keep measuring for after the last scroll event. On the
 * pinned home stage the copy is moved by React from that same scroll, and React
 * commits after our own callback has already run — see ParallaxImage.
 */
const FOLLOW_FRAMES = 4;
let following = 0;

function place(block: HTMLElement) {
  const view = window.innerHeight;
  for (const word of block.children as HTMLCollectionOf<HTMLElement>) {
    const rise = (view - word.getBoundingClientRect().top) / view;
    const t = Math.min(1, Math.max(0, (rise - FADE_FROM) / (FADE_TO - FADE_FROM)));
    // Eased out, so a line arrives rather than stops.
    word.style.opacity = (1 - (1 - t) ** 2).toFixed(3);
  }
}

function run() {
  pending = 0;
  for (const block of blocks) place(block);
  if (following > 0) {
    following -= 1;
    pending = requestAnimationFrame(run);
  }
}

function schedule() {
  following = FOLLOW_FRAMES;
  if (pending === 0) pending = requestAnimationFrame(run);
}

function track(block: HTMLElement) {
  if (blocks.size === 0) {
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
  }
  blocks.add(block);
  place(block);

  return () => {
    blocks.delete(block);
    if (blocks.size === 0) {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (pending) cancelAnimationFrame(pending);
      pending = 0;
    }
  };
}

/**
 * Drops inside any text element in place of its string. The words stay inline
 * with real spaces between them, so wrapping, selection and screen readers see
 * the same sentence the string was.
 */
export function ScrollRevealText({ text }: { text: string }) {
  const block = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = block.current;
    if (!el) return;
    // Someone who has asked for less movement simply gets the copy.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return track(el);
  }, []);

  const words = text.split(" ");
  return (
    <span ref={block}>
      {words.map((word, i) => (
        <span key={i}>
          {word}
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}
