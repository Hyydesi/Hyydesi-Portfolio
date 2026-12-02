"use client";

import { useEffect, useRef, useState } from "react";
import { DotIcon } from "@/components/DotIcon";
import { codeMark, dollarMark, figureMark, nineMark } from "@/data/dotIcons";

const MARKS = {
  figure: { mark: figureMark, tone: "navy" },
  code: { mark: codeMark, tone: "navy" },
  nine: { mark: nineMark, tone: "red" },
  dollar: { mark: dollarMark, tone: "navy" },
} as const;

export type DotName = keyof typeof MARKS;

/** How long after its words ink in it lights: most of their unblurring. */
const LIGHT_AFTER_MS = 250;

/**
 * One of Home's dot-matrix marks set in a line of revealed copy, just before
 * the phrase it leads (/info's About: a dollar before fintech and Web3, the
 * figure before brand identity, the code before Framer, a red 9 before
 * 957). It waits as its pale grid until
 * its words ink in (ScrollRevealText flags the piece it sits in
 * `data-inked`), then crackles and lights up as it does on Home, and goes
 * back to waiting if they fade out again.
 *
 * The mark's picture carries its own margin, so the drawing is set larger
 * than the box it takes in the line, as Home sets it.
 */
export function InlineDot({ name }: { name: DotName }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [lit, setLit] = useState(false);

  useEffect(() => {
    const piece = ref.current?.closest<HTMLElement>("[data-reveal] > span");
    if (!piece) return;
    // The copy isn't tracked under reduced motion, so it is simply lit.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLit(true);
      return;
    }
    // It follows its words: lit a moment after they ink in (once their blur
    // has cleared, so the crackle is seen), and back to its pale grid when
    // they fade out again, so it plays afresh on every pass, as on Home.
    let timer = 0;
    const check = () => {
      window.clearTimeout(timer);
      if (piece.hasAttribute("data-inked")) timer = window.setTimeout(() => setLit(true), LIGHT_AFTER_MS);
      else setLit(false);
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(piece, { attributes: true, attributeFilter: ["data-inked"] });
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  const { mark, tone } = MARKS[name];
  return (
    <span ref={ref} aria-hidden className="relative mr-[0.2em] inline-block h-[1em] w-[1.3em] align-[-0.16em]">
      <DotIcon
        mark={mark}
        play={lit}
        tone={tone}
        className="absolute top-1/2 left-1/2 size-[1.7em] -translate-1/2"
      />
    </span>
  );
}
