"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  FOOTER_INK_REACH,
  footerLetteringViewBox,
  footerLetters,
  footerStrokes,
} from "@/data/footerLettering";

/**
 * "Hyydesi Phan" (FooterReveal's lettering), written on one stroke at a time
 * the way the loading screen writes its lettering (CreatedToCreate): each
 * stroke's brush ink sits under a mask holding its pen path, stroked wider
 * than the ink reaches and grown with `stroke-dashoffset`, so the ink appears
 * along the line the brush was dragged. Over the last moment the stroke's own
 * shape fades into the mask, to catch whatever the pen's sweep missed. A mask
 * is only ever applied to its own stroke, so the wide pen can't bleed onto a
 * neighbour.
 *
 * It waits, blank, until it is well into view, and wipes itself again once it
 * is right out of it, so coming back down to the footer writes it afresh.
 * Once written it holds still.
 */

/** Seconds, except `speed`, which is viewBox units per second. */
const WRITE = {
  lead: 0.1,
  speed: 1800,
  minDuration: 0.12,
  maxDuration: 0.4,
  /** The next stroke sets off this far through the current one. */
  overlap: 0.82,
  /** Pen lift between strokes. */
  gap: 0.02,
  /** The tail that fills in what the pen's sweep missed. */
  settle: 0.12,
};

const STROKES = (() => {
  let t = WRITE.lead;
  return footerStrokes.map((s) => {
    const duration = Math.min(
      WRITE.maxDuration,
      Math.max(WRITE.minDuration, s.length / WRITE.speed),
    );
    const start = t;
    t = start + duration * WRITE.overlap + WRITE.gap;
    return { ...s, start, duration };
  });
})();

/** How much of it has to be on screen before the pen starts. */
const IN_VIEW = 0.4;

export function FooterLettering({ label, className }: { label: string; className?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  const [writing, setWriting] = useState(false);
  // Rendered twice (the pinned stage and the stacked one), so the ids that
  // tie each mask to its stroke must differ between the two.
  const id = useId().replace(/:/g, "");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= IN_VIEW) setWriting(true);
        else if (!entry.isIntersecting) setWriting(false);
      },
      { threshold: [0, IN_VIEW] },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { x, y, width, height } = footerLetteringViewBox;

  return (
    <svg
      ref={ref}
      viewBox={`${x} ${y} ${width} ${height}`}
      className={className}
      role="img"
      aria-label={label}
      data-writing={writing ? "" : undefined}
    >
      <defs>
        {STROKES.map((s) => (
          <path key={s.id} id={`${id}-ink-${s.id}`} d={s.ink} />
        ))}
        {STROKES.map((s) => (
          <mask
            key={s.id}
            id={`${id}-mask-${s.id}`}
            maskUnits="userSpaceOnUse"
            x={x}
            y={y}
            width={width}
            height={height}
          >
            <path
              d={s.pen}
              pathLength={1}
              fill="none"
              stroke="#fff"
              strokeWidth={FOOTER_INK_REACH * 2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="footer-pen"
              style={{
                animationDelay: `${s.start.toFixed(3)}s`,
                animationDuration: `${s.duration.toFixed(3)}s`,
              }}
            />
            <use
              href={`#${id}-ink-${s.id}`}
              fill="#fff"
              className="footer-settle"
              style={{
                animationDelay: `${(s.start + s.duration * 0.72).toFixed(3)}s`,
                animationDuration: `${WRITE.settle}s`,
              }}
            />
          </mask>
        ))}
      </defs>

      {/* Each letter's strokes together, so the joins between them stay closed. */}
      {footerLetters.map((ids) => (
        <g key={ids[0]}>
          {ids.map((strokeId) => (
            <use
              key={strokeId}
              href={`#${id}-ink-${strokeId}`}
              fill="currentColor"
              mask={`url(#${id}-mask-${strokeId})`}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
