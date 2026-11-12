"use client";

import { useEffect, useRef, useState } from "react";

/** How long it takes to grow to full size. */
const GROW_MS = 600;

/**
 * A little picture set in a line of revealed copy, just before the phrase it
 * illustrates (Home's About, Figma 289:30280: an eye before Visual Identity,
 * a browser before Web Design…). Like InlineTool it waits, unseen, until its
 * words ink in (ScrollRevealText flags the piece it sits in `data-inked`),
 * then pops up out of nothing. For someone who has asked for less movement,
 * it is simply there.
 *
 * 45 across to the copy's 29.8 in Figma, so 1.5em, sitting a touch above the
 * line's middle as it does there.
 */
export function InlineIcon({ src }: { src: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    // The piece the reveal flags: the word span right under the copy's own.
    const piece = ref.current?.closest<HTMLElement>("[data-reveal] > span");
    if (!piece) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    // Once it has come, it stays.
    const check = () => {
      if (piece.hasAttribute("data-inked")) setShown(true);
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(piece, { attributes: true, attributeFilter: ["data-inked"] });
    return () => observer.disconnect();
  }, []);

  return (
    <span
      ref={ref}
      aria-hidden
      className="relative mr-[0.2em] inline-block size-[1.5em] align-[-0.4em]"
      style={{
        opacity: shown ? 1 : 0,
        scale: shown ? "1" : "0",
        transition: `opacity ${GROW_MS * 0.6}ms ease-out, scale ${GROW_MS}ms cubic-bezier(0.34, 1.56, 0.64, 1)`,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} className="size-full object-contain" />
    </span>
  );
}
