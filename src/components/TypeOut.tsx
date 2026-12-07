"use client";

import { useEffect, useState } from "react";
import { useIntroSettled } from "./useIntroSettled";

/** Ms per character, and the extra beat a hand takes after a stop or a comma. */
const CHAR_MS = 16;
const STOP_MS = 140;
const COMMA_MS = 60;

export type TypeRun = { text: string; className?: string };

/**
 * A paragraph that types itself out once the page is clear to start (no
 * intro or hand-over covering it), and then stays written. Each run can carry
 * a class of its own (a word in ink).
 *
 * Every character holds its place from the first paint and is only shown, so
 * the paragraph never reflows as it writes. Nothing is put between the typed
 * and the untyped letters but a plain span: anything that can be broken
 * around (a caret drawn as an inline block, say) would let a word half typed
 * break across two lines.
 *
 * Assistive tech gets the text whole. Someone who has asked for less movement
 * gets it straight away.
 */
export function TypeOut({ runs, delay = 200 }: { runs: TypeRun[]; delay?: number }) {
  const settled = useIntroSettled();
  const chars = runs.flatMap((run) => Array.from(run.text, (ch) => ({ ch, className: run.className })));
  const total = chars.length;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (!settled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(total);
      return;
    }
    // When each character is due, from the start, with the beats after stops.
    const due: number[] = [];
    let t = 0;
    for (const { ch } of chars) {
      due.push(t);
      t += CHAR_MS + (/[.!?:]/.test(ch) ? STOP_MS : ch === "," ? COMMA_MS : 0);
    }
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now + delay;
      const elapsed = now - start;
      let n = 0;
      while (n < total && due[n] <= elapsed) n += 1;
      setShown(n);
      if (n < total) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // `chars` follows `runs`, which are fixed for the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settled, total, delay]);

  // Each run split where the typing has got to: what is in, shown, and the
  // rest kept in place unseen — whole runs of text rather than a span to a
  // character, so the face keeps its kerning.
  let from = 0;
  return (
    <>
      <span className="sr-only">{runs.map((run) => run.text).join("")}</span>
      <span aria-hidden>
        {runs.map((run, r) => {
          const length = Array.from(run.text).length;
          const cut = Math.min(length, Math.max(0, shown - from));
          const letters = Array.from(run.text);
          from += length;
          return (
            <span key={r} className={run.className}>
              {letters.slice(0, cut).join("")}
              <span style={{ visibility: "hidden" }}>{letters.slice(cut).join("")}</span>
            </span>
          );
        })}
      </span>
    </>
  );
}

