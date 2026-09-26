"use client";

import { useEffect, useRef, useState } from "react";

/** Per character-step, in ms. Erasing runs a little slower than typing. */
const TYPE_MS = 60;
const ERASE_MS = 78;
/** Full, before it starts clearing. */
const HOLD_MS = 400;
/** Empty, before it goes again. */
const PAUSE_MS = 900;

type Phase = "type" | "erase";

/**
 * The cycle the hero's notes run on, shared with the About rails.
 *
 * Characters fill in left to right, then clear away left to right from the
 * front — not backwards, and without the remaining text sliding over to close
 * the gap. Every character keeps its slot for the whole cycle and is simply
 * shown or hidden, which is what stops a line from reflowing. Whichever
 * character is currently being added or taken away is held lighter.
 *
 * Lines advance by the same *fraction* rather than the same number of
 * characters, so a long line and a short one start and finish together
 * instead of the short one racing ahead.
 */
export function TypedLines({
  lines,
  delay = 0,
  lineClassName,
  startFull = false,
  pace = 1,
  paused = false,
}: {
  lines: string[];
  delay?: number;
  lineClassName?: string;
  /**
   * Begin with the lines already written out, so the first thing the cycle
   * does is hold and then erase. For text that has just been shown some other
   * way and should carry straight on.
   */
  startFull?: boolean;
  /** Stretches every beat of the cycle — 1.5 runs it half as slow again. */
  pace?: number;
  /**
   * Stop the cycle with the lines written out, for as long as this is on.
   * Let go, it carries on from there: a hold, then clearing.
   */
  paused?: boolean;
}) {
  // The longest line sets the step count; every other line is interpolated
  // against it, which is what keeps them in step.
  const steps = Math.max(...lines.map((l) => l.length));

  const [{ phase, step }, setState] = useState<{ phase: Phase; step: number }>({
    phase: "type",
    step: startFull ? steps : 0,
  });

  /** Whether the cycle has been stopped before, so it picks up written out. */
  const resumed = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setState({ phase: "erase", step: 0 });
      return;
    }
    if (paused) {
      resumed.current = true;
      setState({ phase: "type", step: steps });
      return;
    }

    const TYPE = TYPE_MS * pace;
    const ERASE = ERASE_MS * pace;
    let timer = 0;
    let current: Phase = "type";
    let n = startFull || resumed.current ? steps : 0;

    const tick = () => {
      if (n < steps) {
        n += 1;
        setState({ phase: current, step: n });
        timer = window.setTimeout(tick, current === "type" ? TYPE : ERASE);
        return;
      }
      if (current === "type") {
        timer = window.setTimeout(() => {
          current = "erase";
          n = 0;
          setState({ phase: current, step: 0 });
          timer = window.setTimeout(tick, ERASE);
        }, HOLD_MS * pace);
        return;
      }
      timer = window.setTimeout(() => {
        current = "type";
        n = 0;
        setState({ phase: current, step: 0 });
        timer = window.setTimeout(tick, TYPE);
      }, PAUSE_MS * pace);
    };

    // Picking up after a stop, the hold is the only wait; the scattered start
    // was for the first time round.
    timer = window.setTimeout(tick, resumed.current ? 0 : delay);
    return () => window.clearTimeout(timer);
  }, [steps, delay, startFull, pace, paused]);

  const fraction = step / steps;

  return (
    <>
      {lines.map((line, li) => {
        const edge = Math.round(fraction * line.length);
        const from = phase === "erase" ? edge : 0;
        const to = phase === "erase" ? line.length : edge;
        // The character being added sits at the right edge, the one being
        // taken away at the left.
        // A line started full has nothing being added once it is written out,
        // so it holds at full strength and hands over from its feed unchanged.
        const active =
          phase === "erase"
            ? edge
            : (startFull || resumed.current) && edge === line.length
              ? -1
              : edge - 1;

        return (
          <p key={li} className={lineClassName}>
            {[...line].map((ch, i) => (
              <span
                key={i}
                className={
                  i < from || i >= to ? "opacity-0" : i === active ? "opacity-35" : ""
                }
              >
                {ch}
              </span>
            ))}
          </p>
        );
      })}
    </>
  );
}
