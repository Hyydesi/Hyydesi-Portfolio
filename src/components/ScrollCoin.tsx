"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useIntroSettled } from "./useIntroSettled";

/**
 * The coin itself, for anywhere that wants it: sized and coloured by
 * `className` (it draws in the current colour).
 *
 * It starts turning as it appears rather than on the page's clock: once it is
 * on screen with nothing covering the page, `delay` ms on (the time its own
 * entrance takes), and while `shown` — which a place that fades it in holds
 * back until it does. Hidden again, it stops, and starts over when it next
 * appears.
 */
export function ScrollCoin({
  className = "",
  delay = 0,
  shown = true,
}: {
  className?: string;
  delay?: number;
  shown?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const settled = useIntroSettled();
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const spin = shown && settled && onScreen;
  return (
    <div
      ref={ref}
      role="img"
      aria-label="Scroll to explore"
      data-spin={spin ? "" : undefined}
      className={`scroll-coin relative font-text ${className}`}
      style={{ ["--spin-delay" as string]: `${delay}ms` }}
    >
      <div className="scroll-coin-flip absolute inset-0">
        <CoinFace />
        <CoinFace back />
      </div>
    </div>
  );
}

/** One face of the scroll coin; the back one turned to face the other way. */
function CoinFace({ back = false }: { back?: boolean }) {
  // Two coins can be on screen at once (the page's and the slide layer's),
  // each with two faces, so every face has its own paths for its lines.
  const id = useId();
  const top = `${id}-top`;
  const foot = `${id}-foot`;
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden
      className={`scroll-coin-face absolute inset-0 size-full ${back ? "scroll-coin-back" : ""}`}
    >
      <defs>
        {/* The top line reads over the top, the bottom one under the foot,
            both left to right and upright. */}
        <path id={top} d="M 26,100 A 74,74 0 0 1 174,100" />
        <path id={foot} d="M 13,100 A 87,87 0 0 0 187,100" />
      </defs>
      <circle cx="100" cy="100" r="97" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <g fill="currentColor" fontSize="24" letterSpacing="0.3">
        <text textAnchor="middle">
          <textPath href={`#${top}`} startOffset="50%">
            Scroll to Explore
          </textPath>
        </text>
        <text textAnchor="middle">
          <textPath href={`#${foot}`} startOffset="50%">
            Scroll to Explore
          </textPath>
        </text>
      </g>
      {/* The arrow, a stem with its head swept up on either side. */}
      <g
        className="scroll-badge-arrow"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M 100,70 L 100,132" />
        <path d="M 79,111 Q 96,113 100,132 Q 104,113 121,111" />
      </g>
    </svg>
  );
}
