"use client";

import { type RefObject, useEffect, useRef } from "react";

/**
 * Display type whose letters take turns rolling over, one at a time, the way
 * the "THE IDEA IS NOT…" headline does in the reference recording.
 *
 * Each letter sits in a window of its own line's height with a second copy of
 * itself parked just above. To roll, the pair slides down one line: the letter
 * drops out of the bottom of its window while its twin comes in at the top,
 * so for a moment the window holds the foot of one and the head of the other.
 * The twin is identical, so snapping the pair back afterwards shows nothing.
 *
 * Nothing about it is tied to the scroll; it ticks on its own clock while
 * `active` is set, picking a letter that isn't already moving each time.
 */

/** How often another letter sets off. */
const EVERY_MS = 420;

/**
 * The window is cut this much taller than the line at both ends, so caps that
 * reach above a tight line box aren't trimmed at rest, and the twin is parked
 * twice as far again above it so none of it shows through that margin. The
 * roll's distance (`letter-roll` in globals.css) follows from the two.
 */
const SLACK = "0.1em";

const isLetter = (ch: string) => /[\p{L}\p{N}]/u.test(ch);

/**
 * Rolls the letters marked up by `RollingLetters` anywhere inside `ref`, one
 * at a time on one clock, so a heading made of several runs of text (with
 * other things set between them) rolls as one.
 */
export function useLetterRoll(ref: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const letters = [...el.querySelectorAll<HTMLElement>("[data-roll]")];
    let last = -1;
    const timer = window.setInterval(() => {
      // A hidden tab would only bank the ticks up and fire them all at once.
      if (document.hidden) return;
      const idle = letters.filter((l, i) => i !== last && !l.hasAttribute("data-rolling"));
      if (idle.length === 0) return;
      const pick = idle[Math.floor(Math.random() * idle.length)];
      last = letters.indexOf(pick);
      pick.toggleAttribute("data-rolling", true);
    }, EVERY_MS);

    const done = (event: AnimationEvent) => {
      if (event.animationName !== "letter-roll") return;
      (event.target as HTMLElement).toggleAttribute("data-rolling", false);
    };
    el.addEventListener("animationend", done);

    return () => {
      window.clearInterval(timer);
      el.removeEventListener("animationend", done);
      for (const letter of letters) letter.toggleAttribute("data-rolling", false);
    };
  }, [ref, active]);
}

export function RollingText({
  text,
  active = true,
  className,
}: {
  text: string;
  active?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useLetterRoll(ref, active);
  return (
    <span ref={ref} className={className}>
      {/* Read once as the sentence, not letter by letter. */}
      <span className="sr-only">{text}</span>
      <RollingLetters text={text} />
    </span>
  );
}

/** The words, each letter in its window with its twin parked above (hidden from readers). */
export function RollingLetters({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <>
      {words.map((word, w) => (
        <span key={w}>
          {/* A word never breaks between its letters. */}
          <span aria-hidden className="inline-block whitespace-nowrap">
            {[...word].map((ch, i) =>
              // Punctuation stays put and unclipped: a comma hangs below the
              // line box, where a window would cut it off.
              isLetter(ch) ? (
                <span
                  key={i}
                  className="inline-block overflow-hidden align-top"
                  style={{ paddingBlock: SLACK, marginBlock: `-${SLACK}` }}
                >
                  <span data-roll className="relative block">
                    {ch}
                    <span
                      className="absolute inset-x-0 bottom-full"
                      style={{ marginBottom: `calc(${SLACK} * 2)` }}
                    >
                      {ch}
                    </span>
                  </span>
                </span>
              ) : (
                <span key={i}>{ch}</span>
              ),
            )}
          </span>
          {w < words.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}
