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
 * The `ink` variant (Figma 273:29055) reveals word by word rather than by the
 * line: the copy waits in `faint`, out of focus, and a front runs along each
 * line left to right as it climbs, so the page fills in the way it is read. A
 * word's place along its line is traded for a share of one line's rise, which
 * makes the last word of a line and the first of the next go one after the
 * other.
 *
 * The front is a hard line at INK_AT, not a ramp: each word it passes is
 * flagged `data-inked` and comes into focus on its own short transition (in
 * globals.css), so the words arrive one by one instead of a whole sentence
 * sharing a half-lit gradient.
 */
const INK_AT = 0.5;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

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
  if (block.dataset.reveal === "ink") return ink(block, view);
  for (const word of block.children as HTMLCollectionOf<HTMLElement>) {
    const rise = (view - word.getBoundingClientRect().top) / view;
    const t = clamp01((rise - FADE_FROM) / (FADE_TO - FADE_FROM));
    // Eased out, so a line arrives rather than stops.
    word.style.opacity = (1 - (1 - t) ** 2).toFixed(3);
  }
}

function ink(block: HTMLElement, view: number) {
  // The paragraph's box, not the inline run's, so every line is measured from
  // the same left edge across the same width.
  const column = (block.parentElement ?? block).getBoundingClientRect();
  const line = parseFloat(getComputedStyle(block).lineHeight) / view;
  for (const word of block.children as HTMLCollectionOf<HTMLElement>) {
    const box = word.getBoundingClientRect();
    const along = (box.left - column.left) / column.width;
    const rise = (view - box.top) / view - along * line;
    // Toggled rather than set every frame, so a word mid-transition is left
    // to finish it.
    word.toggleAttribute("data-inked", rise >= INK_AT);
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
  // The ink variant's waiting grey is keyed off this, so copy that is never
  // tracked — reduced motion, or before hydration — is simply the copy.
  block.toggleAttribute("data-armed", true);
  place(block);

  return () => {
    block.toggleAttribute("data-armed", false);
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
 *
 * `variant="ink"` turns the fade into the About stage's word-by-word grey to
 * ink; see INK_AT. The element around it should set the settled colour.
 */
export function ScrollRevealText({
  text,
  variant = "fade",
}: {
  text: string;
  variant?: "fade" | "ink";
}) {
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
    <span ref={block} data-reveal={variant}>
      {words.map((word, i) => (
        <span key={i}>
          {word}
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}
