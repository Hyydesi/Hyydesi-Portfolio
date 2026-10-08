"use client";

import { type CSSProperties, useEffect, useState } from "react";

const GLYPHS = "abcdefghijklmnopqrstuvwxyz#$&!^*+@%";
/** How long the whole line takes to settle, and how often the noise changes. */
const SETTLE_MS = 650;
const SHUFFLE_MS = 45;

/**
 * A line that comes up as noise and settles into itself from left to right —
 * the titles on pensatori-irrazionali.com's Universe. Each character churns
 * through random glyphs until its turn, then holds. Spaces are left alone so
 * the words keep their shape while they churn.
 *
 * It plays whenever `text` changes and `play` is on; off, it shows nothing.
 * Screen readers get the line itself, never the noise.
 */
export function ScrambleText({ text, play }: { text: string; play: boolean }) {
  const [shown, setShown] = useState("");

  useEffect(() => {
    if (!play) {
      setShown("");
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      return;
    }

    const began = performance.now();
    let timer = 0;
    const step = () => {
      const t = (performance.now() - began) / SETTLE_MS;
      const settled = Math.floor(t * text.length);
      setShown(
        [...text]
          .map((ch, i) =>
            i < settled || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          )
          .join(""),
      );
      if (settled < text.length) timer = window.setTimeout(step, SHUFFLE_MS);
    };
    step();
    return () => window.clearTimeout(timer);
  }, [text, play]);

  return (
    <>
      <span className="sr-only">{play ? text : ""}</span>
      <span aria-hidden>{shown}</span>
    </>
  );
}

/**
 * A box whose words churn and settle again, left to right, each time the
 * pointer comes onto it — the same noise as ScrambleText, played over words
 * that are already there.
 *
 * The noise is laid over the words rather than in place of them: they stay,
 * hidden, holding the box at its size, since the glyphs that stand in for
 * them are of other widths and would make it twitch.
 */
export function ScrambleOnHover({
  text,
  className,
  style,
}: {
  text: string;
  className?: string;
  style?: CSSProperties;
}) {
  // Bumped on each hover, so a pass starts over even while one is running.
  const [run, setRun] = useState(0);
  const [shown, setShown] = useState<string | null>(null);

  useEffect(() => {
    if (run === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const began = performance.now();
    let timer = 0;
    const step = () => {
      const settled = Math.floor(((performance.now() - began) / SETTLE_MS) * text.length);
      if (settled >= text.length) {
        setShown(null);
        return;
      }
      setShown(
        [...text]
          .map((ch, i) =>
            i < settled || ch === " " ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
          )
          .join(""),
      );
      timer = window.setTimeout(step, SHUFFLE_MS);
    };
    step();
    return () => window.clearTimeout(timer);
  }, [run, text]);

  return (
    <span
      className={`relative ${className ?? ""}`}
      style={style}
      onPointerEnter={() => setRun((n) => n + 1)}
    >
      <span className={shown === null ? undefined : "invisible"}>{text}</span>
      {/* Always there, and never under the pointer: a layer taken off the
          page from under it makes the browser count the pointer as coming
          onto the box afresh, which would start the noise over and over. */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden px-[inherit] py-[inherit]"
      >
        {shown}
      </span>
    </span>
  );
}
