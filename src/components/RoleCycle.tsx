"use client";

import { useEffect, useState } from "react";

/** Per character, in ms. Quicker than the rails: the intro only lasts so long. */
const TYPE_MS = 38;
const ERASE_MS = 22;
/** Written out, before it starts clearing. */
const HOLD_MS = 380;
/** Cleared, before the next one starts. */
const PAUSE_MS = 120;

type State = { word: number; phase: "type" | "erase"; n: number };

/**
 * Types the first word on, then swaps through the rest in turn and back round
 * to the first, where it stops: each is cleared away from the front, the way
 * TypedLines does it, and the next typed in over the same spot. The character
 * being added or taken away is held lighter.
 *
 * At these speeds the round is about five seconds, which the intro outlasts,
 * so it is back at rest on the first word as the page rises over it.
 */
export function RoleCycle({ words, delay = 0 }: { words: string[]; delay?: number }) {
  const [{ word, phase, n }, setState] = useState<State>({ word: 0, phase: "type", n: 0 });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setState({ word: 0, phase: "type", n: words[0].length });
      return;
    }

    let timer = 0;
    let state: State = { word: 0, phase: "type", n: 0 };
    let round = false;
    const go = (next: State, wait: number) => {
      state = next;
      setState(next);
      timer = window.setTimeout(tick, wait);
    };

    const tick = () => {
      const length = words[state.word].length;
      if (state.n < length) {
        const n = state.n + 1;
        const done = n === length;
        if (state.phase === "type") {
          // Back on the first word, written out: the round is over.
          if (done && round && state.word === 0) {
            setState({ ...state, n });
            return;
          }
          go({ ...state, n }, done ? HOLD_MS : TYPE_MS);
        } else {
          go({ ...state, n }, done ? PAUSE_MS : ERASE_MS);
        }
        return;
      }
      if (state.phase === "type") go({ ...state, phase: "erase", n: 0 }, ERASE_MS);
      else {
        const word = (state.word + 1) % words.length;
        if (word === 0) round = true;
        go({ word, phase: "type", n: 0 }, TYPE_MS);
      }
    };

    timer = window.setTimeout(tick, delay);
    return () => window.clearTimeout(timer);
  }, [words, delay]);

  const text = words[word];
  // Typing fills from the left; erasing clears from the left too, so the
  // characters still standing never move.
  const from = phase === "erase" ? n : 0;
  const to = phase === "erase" ? text.length : n;
  const active = phase === "erase" ? n : n < text.length ? n - 1 : -1;

  return (
    <span aria-hidden>
      {[...text].map((ch, i) => (
        <span
          key={`${word}-${i}`}
          className={i < from || i >= to ? "opacity-0" : i === active ? "opacity-35" : ""}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}
