"use client";

import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * The real name turning into the working one, on a loop (/info's opening):
 *
 *   PHAN HUY THẾ
 *   → the U pushes up into a Y          PHAN HYY THẾ
 *   → the TH drops away under a D       PHAN HYY DẾ
 *   → the marks lift off, and DE closes up to HYY      PHAN HYYDE
 *   → SI flickers on after it           PHAN HYYDESI
 *   → and HYYDESI and PHAN change places, turning navy    HYYDESI PHAN
 *
 * then holds, fades, and starts over. Set in Dinh Tuong as real letters, so each piece can move on its own; the widths that change are
 * measured from the letters themselves and eased between.
 *
 * With reduced motion asked for it simply reads HYYDESI PHAN.
 */

/** The steps, and when each starts, in ms from the top of the loop. */
const STEPS = [
  { at: 0 }, // PHAN HUY THẾ
  { at: 1400 }, // U → Y
  { at: 2200 }, // TH → D
  { at: 3000 }, // marks off, DE closes up
  { at: 3800 }, // SI flickers on
  { at: 4700 }, // HYYDESI ⇄ PHAN
] as const;
/** How long it holds the finished name, and the fade between loops. */
const LOOP_MS = 8200;
const FADE_MS = 400;

const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
const MOVE_MS = 600;

export function NameMorph({ className = "", style }: { className?: string; style?: CSSProperties }) {
  const [step, setStep] = useState(0);
  const [fading, setFading] = useState(false);
  const [still, setStill] = useState(false);

  // Widths, read from the letters: the U and the Y, the TH and the D, SI, the
  // space, and the two words that change places.
  const refs = {
    u: useRef<HTMLSpanElement>(null),
    y: useRef<HTMLSpanElement>(null),
    th: useRef<HTMLSpanElement>(null),
    d: useRef<HTMLSpanElement>(null),
    si: useRef<HTMLSpanElement>(null),
    space: useRef<HTMLSpanElement>(null),
    phan: useRef<HTMLSpanElement>(null),
    hyy: useRef<HTMLSpanElement>(null),
  };
  const [w, setW] = useState({ u: 0, y: 0, th: 0, d: 0, si: 0, space: 0, phan: 0 });

  useLayoutEffect(() => {
    const measure = () =>
      setW({
        u: refs.u.current?.offsetWidth ?? 0,
        y: refs.y.current?.offsetWidth ?? 0,
        th: refs.th.current?.offsetWidth ?? 0,
        d: refs.d.current?.offsetWidth ?? 0,
        si: refs.si.current?.offsetWidth ?? 0,
        space: refs.space.current?.offsetWidth ?? 0,
        phan: refs.phan.current?.offsetWidth ?? 0,
      });
    measure();
    // The face may arrive after the first layout.
    document.fonts?.ready.then(measure);
    const observer = new ResizeObserver(measure);
    if (refs.phan.current) observer.observe(refs.phan.current);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setStill(true);
      setStep(STEPS.length - 1);
      return;
    }
    let timers: number[] = [];
    const run = () => {
      timers.forEach(clearTimeout);
      timers = [];
      setFading(false);
      setStep(0);
      STEPS.forEach((s, i) => {
        if (i) timers.push(window.setTimeout(() => setStep(i), s.at));
      });
      timers.push(window.setTimeout(() => setFading(true), LOOP_MS - FADE_MS));
      timers.push(window.setTimeout(run, LOOP_MS));
    };
    run();
    return () => timers.forEach(clearTimeout);
  }, []);

  // A fresh loop starts from where it began without easing back.
  const snap = step === 0 && !fading;
  // A duration for a `transition`: nothing at all on a fresh loop, so it
  // starts from the top at once rather than easing back.
  const t = (ms = MOVE_MS, delay = 0) => (snap || still ? "0ms" : `${ms}ms ${EASE} ${delay}ms`);

  // HYYDESI's width once it is whole (its space closed, SI in), read as the
  // swap starts — layout, so the moves themselves don't count.
  const hyydesiWidth = refs.hyy.current?.offsetWidth ?? 0;
  const swapped = step >= 5;

  return (
    <span
      aria-label="Phan Huy Thế, who goes by Hyydesi Phan"
      role="img"
      className={`relative inline-flex items-end font-[family-name:var(--font-dinh-tuong)] font-extrabold [&_*]:shrink-0 leading-[1.2] whitespace-nowrap uppercase ${className}`}
      style={{
        ...style,
        // Navy once it reads HYYDESI PHAN, as the two words settle in place.
        color: swapped ? "var(--color-navy)" : undefined,
        opacity: fading ? 0 : 1,
        transition: `opacity ${FADE_MS}ms linear, color ${t(600, 400)}`,
      }}
    >
      {/* PHAN, which ends up after HYYDESI. */}
      <span
        ref={refs.phan}
        aria-hidden
        className="inline-block"
        style={{
          transform: swapped ? `translateX(${hyydesiWidth + w.space}px)` : "none",
          transition: `transform ${t(800)}`,
        }}
      >
        PHAN
      </span>
      <span ref={refs.space} aria-hidden className="inline-block" style={{ width: "0.24em" }} />

      {/* HYY…, which ends up first. */}
      <span
        ref={refs.hyy}
        aria-hidden
        className="inline-flex items-end"
        style={{
          transform: swapped ? `translateX(${-(w.phan + w.space)}px)` : "none",
          transition: `transform ${t(800)}`,
        }}
      >
        H{/* The U pushed up out of its place by a Y from below. */}
        <Roll
          from={<span ref={refs.u}>U</span>}
          to={<span ref={refs.y}>Y</span>}
          on={step >= 1}
          up
          width={step >= 1 ? w.y : w.u}
          transition={t()}
        />
        Y{/* The space between HYY and the rest, closing up. */}
        <span
          className="inline-block"
          style={{ width: step >= 3 ? 0 : w.space, transition: `width ${t()}` }}
        />
        {/* The TH dropped away under a D from above. */}
        <Roll
          from={<span ref={refs.th}>TH</span>}
          to={<span ref={refs.d}>D</span>}
          on={step >= 2}
          width={step >= 2 ? w.d : w.th}
          transition={t()}
        />
        {/* Ế, its marks lifting off to leave E. */}
        <span className="relative inline-block">
          <span style={{ opacity: step >= 3 ? 1 : 0, transition: `opacity ${t(300)}` }}>E</span>
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-0"
            style={{
              opacity: step >= 3 ? 0 : 1,
              transform: step >= 3 ? "translateY(-0.35em)" : "none",
              transition: `opacity ${t(400)}, transform ${t(400)}`,
            }}
          >
            Ế
          </span>
        </span>
        {/* SI, flickering on. */}
        <span
          className="inline-block overflow-hidden"
          style={{ width: step >= 4 ? w.si : 0, transition: `width ${t(300)}` }}
        >
          <span ref={refs.si} className={`inline-block ${step >= 4 && !still ? "name-flicker" : ""}`}>
            SI
          </span>
        </span>
      </span>
    </span>
  );
}

/**
 * One piece of a word swapped for another by rolling: `up`, the old goes up
 * and the new comes up from below; otherwise the old drops and the new comes
 * down from above. The box eases from one's width to the other's.
 */
function Roll({
  from,
  to,
  on,
  up = false,
  width,
  transition,
}: {
  from: React.ReactNode;
  to: React.ReactNode;
  on: boolean;
  up?: boolean;
  width: number;
  transition: string;
}) {
  const away = up ? "-100%" : "100%";
  const enter = up ? "100%" : "-100%";
  return (
    <span
      className="relative inline-block overflow-hidden align-bottom"
      style={{ width: width || undefined, transition: `width ${transition}` }}
    >
      <span
        className="inline-block whitespace-nowrap"
        style={{ transform: `translateY(${on ? away : "0"})`, transition: `transform ${transition}` }}
      >
        {from}
      </span>
      <span
        className="absolute top-0 left-0 inline-block whitespace-nowrap"
        style={{ transform: `translateY(${on ? "0" : enter})`, transition: `transform ${transition}` }}
      >
        {to}
      </span>
    </span>
  );
}
