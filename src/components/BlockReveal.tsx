"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";

/**
 * A line-by-line block reveal, timed off the reference recording. Over each
 * rendered line a navy bar starts as a hairline at the line's right end and
 * grows leftward — slowly, then faster — until it covers the line. The words
 * switch on underneath it the moment it does, with no hold, and the bar snaps
 * back to the left, uncovering the line from its right end first. Each line
 * starts a beat after the one above it.
 *
 * The lines are found by setting the words out exactly as the heading wraps
 * them and grouping them by where they land, so every bar fits the text that
 * is actually on screen. Once it has played, the element goes back to being
 * the plain string.
 */

/**
 * One line's whole run: 400ms growing and 250ms drawing back, as measured.
 * The split lives in the `block-bar` keyframes in globals.css.
 */
export const BLOCK_MS = 650;
/** How far behind the line above it each line starts. */
export const BLOCK_STAGGER_MS = 100;

/**
 * For what sits under a block-revealed heading: hidden and a little low until
 * `shown`, then rising into place once the heading's first line has had its
 * turn (or `delay` ms on), so the words come before the things they head.
 * Taken back, it simply goes, at once.
 */
export function riseAfterHeading(shown: boolean, delay = BLOCK_MS + BLOCK_STAGGER_MS): CSSProperties {
  return shown
    ? {
        opacity: 1,
        transform: "none",
        transition: `opacity 600ms ease ${delay}ms, transform 900ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`,
      }
    : { opacity: 0, transform: "translateY(3cqw)", transition: "none" };
}

export function BlockReveal({
  text,
  play,
  delay = 0,
  barClassName = "bg-navy",
  lineClassName = "",
  after,
  duration = BLOCK_MS,
}: {
  text: string;
  /**
   * `null` for no entrance — just the text. `false` while it waits its turn,
   * hidden. `true` to play.
   */
  play: boolean | null;
  delay?: number;
  /** The bar's colour, for text set on a ground the navy wouldn't show on. */
  barClassName?: string;
  /** Added to each line — `mx-auto` for a heading that is centred. */
  lineClassName?: string;
  /** What the text becomes once it has played, if not the plain string. */
  after?: ReactNode;
  /** One line's whole run, for a page that wants it taken more slowly. */
  duration?: number;
}) {
  const measureRef = useRef<HTMLSpanElement>(null);
  const [lines, setLines] = useState<string[] | null>(null);
  const [done, setDone] = useState(false);

  // Measured once the words are on the page in their real face, so a font
  // arriving late cannot move a break after the bars have been cut to fit —
  // and only when it is time to play, so the breaks are the ones on screen
  // then, not the ones of a window that has since been resized or of a layer
  // that was hidden when the page loaded.
  useEffect(() => {
    if (!play || lines) return;
    let cancelled = false;
    document.fonts.ready.then(() => {
      const el = measureRef.current;
      if (cancelled || !el) return;
      const rows: string[][] = [];
      let top = Number.NaN;
      for (const word of el.children as HTMLCollectionOf<HTMLElement>) {
        if (word.offsetTop !== top) {
          rows.push([]);
          top = word.offsetTop;
        }
        rows[rows.length - 1].push((word.textContent ?? "").trim());
      }
      setLines(rows.map((row) => row.join(" ")));
    });
    return () => {
      cancelled = true;
    };
  }, [play, lines]);

  // A scrubbed page can take a reveal back: put the bars back in place,
  // hidden, so the next play runs from the start again, measured afresh.
  useEffect(() => {
    if (play !== false) return;
    if (done) setDone(false);
    if (lines) setLines(null);
  }, [play, done, lines]);

  if (play === null || done) return <>{after ?? text}</>;

  // What it becomes is set a letter to a box (RollingText), which drops the
  // face's kerning and so runs a little wider. Measured and played kerned,
  // a line that only just fitted would break again the moment it handed over
  // and the heading would jump a line; set the same way, the two agree.
  const unkerned = after ? "[font-kerning:none] [font-variant-ligatures:none]" : "";

  if (!lines) {
    const words = text.split(" ");
    return (
      <span ref={measureRef} className={`opacity-0 ${unkerned}`}>
        {words.map((word, i) => (
          <span key={i}>
            {word}
            {i < words.length - 1 ? " " : null}
          </span>
        ))}
      </span>
    );
  }

  return (
    <>
      {lines.map((line, i) => {
        const start = delay + i * BLOCK_STAGGER_MS * (duration / BLOCK_MS);
        const last = i === lines.length - 1;
        return (
          <span key={i} className={`relative block w-fit whitespace-nowrap ${unkerned} ${lineClassName}`}>
            <span
              style={
                play
                  ? { animation: `block-text ${duration}ms linear ${start}ms both` }
                  : { opacity: 0 }
              }
            >
              {line}
            </span>
            {/* Cut to the glyphs rather than the whole line box, which carries
                the line-height's air above and below. */}
            <span
              aria-hidden
              className={`absolute inset-x-0 top-1/2 h-[0.92em] -translate-y-1/2 ${barClassName}`}
              style={
                play
                  ? { animation: `block-bar ${duration}ms ${start}ms both` }
                  : { clipPath: "inset(0 0 0 100%)" }
              }
              onAnimationEnd={last ? () => setDone(true) : undefined}
            />
          </span>
        );
      })}
    </>
  );
}
