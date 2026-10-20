"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";

/**
 * How far apart the words sit round the cylinder — with the radius, the line
 * spacing: 3.4em round 15° is a little under an em from one face to the next.
 */
const GAP_DEG = 15;
/** How far past the first and last word the turn runs, so each enters and leaves. */
const OVERRUN_DEG = 72;
/** How lit a word is before the drum has brought it round to the front. */
const UNLIT = 0.15;

/**
 * Words set round a turning cylinder, after React Bits Pro's 3D Text Reveal:
 * each word sits a step further round, facing out, and as `progress` runs
 * 0 → 1 the cylinder turns so the words roll up into view from the bottom one
 * after another, face the reader in the middle, and roll away over the top.
 * The ones turned away are hidden, so only the near face of the drum shows.
 *
 * Each word comes up dim and lights up as the drum brings it to the front —
 * over the step before it gets there — then stays lit as it rolls on, so the
 * line is lit word by word by the scroll.
 *
 * The drum's radius is set with the type, in the font's own `em`, so the
 * words stay a line apart at any size.
 */
export function TextCylinder({
  words,
  progress,
  className = "",
  style,
}: {
  words: string[];
  progress: number;
  className?: string;
  style?: CSSProperties;
}) {
  const span = (words.length - 1) * GAP_DEG;
  const turn = -OVERRUN_DEG + progress * (span + 2 * OVERRUN_DEG);
  return (
    <div
      aria-label={words.join(" ")}
      role="img"
      className={`pointer-events-none flex items-center justify-center [perspective:9em] ${className}`}
      style={style}
    >
      <div
        className="relative [transform-style:preserve-3d]"
        style={{ transform: `rotateX(${turn}deg)` }}
      >
        {words.map((word, i) => (
          <span
            key={`${word}-${i}`}
            aria-hidden
            className="absolute top-1/2 left-1/2 whitespace-nowrap [backface-visibility:hidden]"
            style={{
              transform: `translate(-50%, -50%) rotateX(${-i * GAP_DEG}deg) translateZ(3.4em)`,
              opacity: UNLIT + (1 - UNLIT) * Math.min(1, Math.max(0, (turn - (i - 1) * GAP_DEG) / GAP_DEG)),
            }}
          >
            {word}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * The cylinder on its own stretch of a flowing page: the section is
 * `scroll` tall, the cylinder holds still in the window while it passes, and
 * the turn follows how far through it the reader is.
 */
export function ScrollTextCylinder({
  words,
  scroll = "260vh",
  className = "",
}: {
  words: string[];
  scroll?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const box = el.getBoundingClientRect();
      const range = box.height - window.innerHeight;
      setProgress(range <= 0 ? 0 : Math.min(1, Math.max(0, -box.top / range)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={ref} className="relative" style={{ height: scroll }}>
      <div className="sticky top-0 h-screen overflow-hidden">
        <TextCylinder words={words} progress={progress} className={`absolute inset-0 ${className}`} />
      </div>
    </div>
  );
}
