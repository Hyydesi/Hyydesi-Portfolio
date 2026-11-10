"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useInView } from "./useInView";

/**
 * A figure whose characters are slot reels — React Bits' Glyph Lottery
 * (pro.reactbits.dev/docs/components/glyph-lottery), rebuilt from its
 * documented behaviour and defaults, since its source isn't public.
 *
 * When the figure scrolls into view every reel spins, glyphs rolling up
 * through a window one line tall, blurred along the spin and shaded at the
 * window's top and bottom. Then they stop one at a time from the left: each
 * one runs a little past its character, settles back onto it, and flashes the
 * accent colour as it locks in. Clicking the figure pulls the lever again.
 *
 * Digits spin through digits, capitals through capitals, lowercase through
 * lowercase; anything else ($, +, spaces) stands still. Every reel is as wide
 * as the character it lands on, which sits in it unseen, so the figure keeps
 * its width while it spins. Screen readers get the figure itself; with
 * reduced motion it is simply there.
 */

/** Glyphs a second while a reel spins at full speed. */
const SPIN_SPEED = 22;
/** Seconds before the first reel stops, and between each stop after it. */
const DURATION = 0.5;
const STAGGER = 0.06;
/** How far a reel runs past its character before settling (0–1), and how long that takes. */
const BOUNCE = 0.45;
const SETTLE = 0.45;
/** Vertical motion blur while spinning, and the shading at the window's edges (0–1). */
const BLUR = 0.6;
const FADE = 0.7;
/** How strongly a reel flashes the accent as it locks (0–1), and how long the flash fades. */
const FLASH = 0.6;
const FLASH_MS = 600;

const SETS = ["0123456789", "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz"];
const setOf = (ch: string) => SETS.find((set) => set.includes(ch));
const pick = (set: string) => set[Math.floor(Math.random() * set.length)];

/** One reel's strip: where it starts, what it rolls through, where it lands, one to spare past it. */
type Strip = { glyphs: string[]; land: number; stop: number };

export function GlyphLottery({
  text,
  lineHeight = 1.1,
  accent = "#5227FF",
  delay = 0,
  hidden = false,
}: {
  text: string;
  /** Also the height of each reel's window. */
  lineHeight?: number;
  /** The colour a reel flashes as it locks in. */
  accent?: string;
  /** Milliseconds to hold before the reels start, to set several figures off in turn. */
  delay?: number;
  /** Keep the figure out of sight until its first spin, rather than showing it still. */
  hidden?: boolean;
}) {
  const [ref, inView] = useInView<HTMLSpanElement>();
  const [strips, setStrips] = useState<Strip[] | null>(null);
  const [spun, setSpun] = useState(false);
  const reels = useRef<(HTMLSpanElement | null)[]>([]);
  const blurId = useId().replace(/:/g, "");
  const blurRef = useRef<SVGFEGaussianBlurElement>(null);
  const chars = [...text];

  const spin = useCallback(() => {
    setSpun(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let order = 0;
    setStrips(
      [...text].map((ch) => {
        const set = setOf(ch);
        if (!set) return { glyphs: [ch], land: 0, stop: 0 };
        const stop = DURATION + order++ * STAGGER;
        const land = Math.max(3, Math.round(SPIN_SPEED * stop));
        const glyphs = [ch, ...Array.from({ length: land - 1 }, () => pick(set)), ch, pick(set)];
        return { glyphs, land, stop };
      }),
    );
  }, [text]);

  // The first spin, as the figure comes into view.
  useEffect(() => {
    if (!inView) return;
    const timer = window.setTimeout(spin, delay);
    return () => window.clearTimeout(timer);
  }, [inView, delay, spin]);

  // Runs the reels laid out by `spin`, writing straight to them each frame.
  useEffect(() => {
    if (!strips) return;
    const root = ref.current;
    if (!root) return;
    const style = getComputedStyle(root);
    const fontPx = parseFloat(style.fontSize);
    const ink = style.color;
    const flashFrom = `color-mix(in srgb, ${accent} ${FLASH * 100}%, ${ink})`;
    blurRef.current?.setAttribute("stdDeviation", `0 ${(BLUR * fontPx * 0.06).toFixed(2)}`);
    const shade = `linear-gradient(to bottom, rgba(0,0,0,${1 - FADE}), #000 30%, #000 70%, rgba(0,0,0,${1 - FADE}))`;

    const flashed = new Set<number>();
    const end = Math.max(...strips.map((s) => s.stop)) + SETTLE;
    const began = performance.now();
    let frame = 0;
    const tick = () => {
      const t = (performance.now() - began) / 1000;
      strips.forEach((strip, i) => {
        const reel = reels.current[i];
        if (!reel || strip.land === 0) return;
        const window_ = reel.parentElement as HTMLElement;
        let p: number;
        if (t < strip.stop) {
          // At full speed, evenly, so it lands on its character just as its stop comes.
          p = (strip.land * t) / strip.stop;
          reel.style.filter = `url(#${blurId})`;
          window_.style.maskImage = shade;
        } else {
          // Past it and back: a half-wave that dies away over the settle.
          const u = Math.min(1, (t - strip.stop) / SETTLE);
          p = strip.land + BOUNCE * 0.5 * Math.sin(Math.PI * u) * (1 - u);
          reel.style.filter = "";
          window_.style.maskImage = "";
          if (!flashed.has(i)) {
            flashed.add(i);
            reel.animate([{ color: flashFrom }, { color: ink }], { duration: FLASH_MS, easing: "ease-out" });
          }
        }
        reel.style.transform = `translateY(${(-p * lineHeight).toFixed(4)}em)`;
      });
      if (t < end) {
        frame = requestAnimationFrame(tick);
        return;
      }
      // Done: back to the top of each strip, which is the character it landed
      // on too, so nothing changes as the strips give way to the bare figure.
      for (const reel of reels.current) if (reel) reel.style.transform = "";
      setStrips(null);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [strips, accent, lineHeight, blurId, ref]);

  return (
    <span ref={ref} className="relative inline-block cursor-default select-none" onClick={spin}>
      <span className="sr-only">{text}</span>
      <svg aria-hidden className="absolute size-0">
        <filter id={blurId}>
          <feGaussianBlur ref={blurRef} stdDeviation="0 2" />
        </filter>
      </svg>
      <span aria-hidden className={`whitespace-pre ${hidden && !spun ? "invisible" : ""}`}>
        {chars.map((ch, i) => {
          const strip = strips?.[i];
          return (
            // The window: as wide as the character it lands on, one line tall.
            <span
              key={i}
              className="relative inline-block overflow-hidden align-top"
              style={{ height: `${lineHeight}em`, lineHeight }}
            >
              <span className="invisible">{ch}</span>
              <span
                ref={(el) => {
                  reels.current[i] = el;
                }}
                className="absolute top-0 left-1/2 flex flex-col items-center"
                style={{ translate: "-50% 0" }}
              >
                {(strip ? strip.glyphs : [ch]).map((glyph, j) => (
                  <span key={j} style={{ height: `${lineHeight}em` }}>
                    {glyph}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
