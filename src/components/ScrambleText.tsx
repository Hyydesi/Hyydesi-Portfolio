"use client";

import { useEffect, useState } from "react";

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
