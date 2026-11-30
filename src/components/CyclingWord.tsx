"use client";

import { useEffect, useRef, useState } from "react";
import { TypeOn } from "./TypeOn";
import { TypedLines } from "./TypedLines";

/**
 * How far apart the words set off, at most. The loading screen shows its
 * columns for only about three and a half seconds once they have typed on, so
 * every word has to be under way inside the first of them; spread wider, most
 * of a column was still waiting its turn when the screen faded, and read as
 * standing still.
 */
const SPREAD_MS = 1200;

/**
 * A stable offset per word, so a column of them finds its own beat rather
 * than flashing in unison. Taken from the text rather than `Math.random`,
 * which would differ between the server and client renders.
 */
function offsetFor(text: string, salt: number) {
  let hash = salt;
  for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) % 6007;
  return hash % SPREAD_MS;
}

/**
 * A word that types on with the screen around it and then carries on typing
 * and clearing itself, the way the About rails do. Each starts from a
 * scattered offset, and a cycle runs as long as its word, so a column of them
 * drifts further apart the longer it runs instead of falling back into step.
 *
 * It hands over when its own last character has landed: the type-on is all
 * CSS, so that moment is its last animation ending. The type-on starts from
 * the first paint, before the page is hydrated, so a word quick enough can
 * finish before anything is listening; on hydrating it checks whether that
 * has already happened, and listens for it otherwise. Like TypeOn, it waits
 * for `data-typing` on an ancestor.
 */
export function CyclingWord({
  text,
  at,
  step,
  pace = 1.6,
  salt = 0,
}: {
  text: string;
  /** When it types on, in ms. */
  at: number;
  step: number;
  /** How slowly it cycles; see TypedLines. */
  pace?: number;
  /** Sets two columns of the same words off on different beats. */
  salt?: number;
}) {
  const [cycling, setCycling] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (cycling) return;
    const chars = ref.current?.querySelectorAll<HTMLElement>(".type-char");
    const last = chars?.[chars.length - 1];
    if (!last) return;
    // Already landed, its animation run out before we got here.
    const runs = last.getAnimations();
    if (runs.length && runs.every((run) => run.playState === "finished")) {
      setCycling(true);
      return;
    }
    const done = (event: AnimationEvent) => {
      if (event.animationName === "type-char") setCycling(true);
    };
    last.addEventListener("animationend", done);
    return () => last.removeEventListener("animationend", done);
  }, [cycling]);

  if (cycling) {
    return (
      <span className="block">
        <TypedLines lines={[text]} delay={offsetFor(text, salt)} startFull pace={pace} />
      </span>
    );
  }
  return (
    <span ref={ref}>
      <TypeOn text={text} at={at} step={step} />
    </span>
  );
}
