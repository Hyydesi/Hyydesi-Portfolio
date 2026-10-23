"use client";

import { type CSSProperties, useEffect, useRef } from "react";

/**
 * A paragraph that lights up letter by letter as it is scrolled through — the
 * "Great B2B founders…" heading on bymonolog.com, measured off the running
 * site.
 *
 * There every letter is its own box at a fifth of its opacity, and a front
 * runs through them in reading order, bringing each one up to full over the
 * width of about five letters. What drives it is the paragraph's own place in
 * the window and nothing else: the front sets off as the paragraph's top
 * rises past 85% of the window's height and reaches the last letter as its
 * bottom does. Sampled at five scroll positions, the share of letters lit
 * matched that span to within a few letters; stop scrolling and the front
 * stops with it.
 *
 *     progress = (0.85·viewport − top) / height
 *
 * Words are kept whole, so lines break where they would without the letters.
 * Screen readers get the paragraph itself; with reduced motion it is simply
 * there, fully lit.
 */

/** How faint a letter waits, and how many letters the front takes to bring one up. */
const DIM = 0.2;
const FRONT = 5;
/** Where on the window the paragraph's top starts the front, and its bottom ends it. */
const LINE = 0.85;

export function HighlightText({
  text,
  className,
  style,
}: {
  text: string;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");

  useEffect(() => {
    const block = ref.current;
    if (!block) return;
    const letters = [...block.querySelectorAll<HTMLElement>("[data-letter]")];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (const letter of letters) letter.style.opacity = "1";
      return;
    }

    let last = -1;
    let frame = 0;
    const place = () => {
      frame = 0;
      const box = block.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (window.innerHeight * LINE - box.top) / box.height));
      if (progress === last) return;
      last = progress;
      // The front runs from before the first letter to past the last, so both
      // ends of the paragraph rest fully dim and fully lit.
      const front = progress * (letters.length + FRONT);
      letters.forEach((letter, i) => {
        const lit = Math.min(1, Math.max(0, (front - i) / FRONT));
        letter.style.opacity = (DIM + (1 - DIM) * lit).toFixed(3);
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place);
    };
    place();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [text]);

  return (
    <p ref={ref} className={className} style={style}>
      <span className="sr-only">{text}</span>
      <span aria-hidden>
        {words.map((word, w) => (
          <span key={w}>
            <span className="inline-block whitespace-nowrap">
              {[...word].map((ch, i) => (
                // Dim from the first paint, so the paragraph doesn't flash lit before the script runs.
                <span key={i} data-letter className="inline-block" style={{ opacity: DIM }}>
                  {ch}
                </span>
              ))}
            </span>
            {w < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    </p>
  );
}
