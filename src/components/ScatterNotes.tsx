"use client";

import { useEffect, useState } from "react";
import { type ScatterCluster, scatterClusters } from "@/data/site";

/** Per character-step, in ms. Erasing runs a little slower than typing. */
const TYPE_MS = 60;
const ERASE_MS = 78;
/** Full, before it starts clearing. */
const HOLD_MS = 400;
/** Empty, before it goes again. */
const PAUSE_MS = 900;

type Phase = "type" | "erase";

/**
 * The clusters of small mono notes dotted around the hero.
 *
 * The cycle matches the reference recording: characters fill in left to right,
 * then clear away left to right from the front — not backwards, and without
 * the remaining text sliding over to close the gap. Every character keeps its
 * slot for the whole cycle and is simply shown or hidden, which is what stops
 * the line from reflowing. Whichever character is currently being added or
 * taken away is held lighter than the rest.
 *
 * Within a cluster the lines advance by the same *fraction* rather than the
 * same number of characters, so a long line and a short one start and finish
 * together instead of the short one racing ahead.
 *
 * The type is sized in `cqw`, not pixels, for the same reason the wordmark and
 * the bio are: the gaps they sit in are percentages of the frame, so fixed
 * pixels would stay put while the gap narrowed and the lines would run under
 * the artwork. In `cqw` the geometry is identical at every width — 0.764cqw is
 * 11px at 1440.
 *
 * Below `lg` the hero stacks in flow and there are no gaps to sit in, so they
 * drop out entirely rather than colliding with the artwork.
 */
export function ScatterNotes() {
  return (
    <div aria-hidden className="pointer-events-none hidden lg:block">
      {scatterClusters.map((cluster) => (
        <Cluster key={cluster.lines[0]} cluster={cluster} />
      ))}
    </div>
  );
}

function Cluster({ cluster }: { cluster: ScatterCluster }) {
  // The longest line sets the step count; every other line is interpolated
  // against it, which is what keeps them in step.
  const steps = Math.max(...cluster.lines.map((l) => l.length));

  const [{ phase, step }, setState] = useState<{ phase: Phase; step: number }>({
    phase: "type",
    step: 0,
  });

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setState({ phase: "erase", step: 0 });
      return;
    }

    let timer = 0;
    let current: Phase = "type";
    let n = 0;

    const tick = () => {
      if (n < steps) {
        n += 1;
        setState({ phase: current, step: n });
        timer = window.setTimeout(tick, current === "type" ? TYPE_MS : ERASE_MS);
        return;
      }
      if (current === "type") {
        timer = window.setTimeout(() => {
          current = "erase";
          n = 0;
          setState({ phase: current, step: 0 });
          timer = window.setTimeout(tick, ERASE_MS);
        }, HOLD_MS);
        return;
      }
      timer = window.setTimeout(() => {
        current = "type";
        n = 0;
        setState({ phase: current, step: 0 });
        timer = window.setTimeout(tick, TYPE_MS);
      }, PAUSE_MS);
    };

    timer = window.setTimeout(tick, cluster.delay);
    return () => window.clearTimeout(timer);
  }, [steps, cluster.delay]);

  const fraction = step / steps;

  return (
    <div
      className="intro-fade absolute font-mono text-[0.764cqw] leading-[1.7] tracking-[0.16em] whitespace-nowrap text-grey uppercase"
      style={{
        left: `${cluster.x}%`,
        top: `${cluster.y}%`,
        ["--intro-delay" as string]: "420ms",
      }}
    >
      {cluster.lines.map((line) => {
        const edge = Math.round(fraction * line.length);
        const from = phase === "erase" ? edge : 0;
        const to = phase === "erase" ? line.length : edge;
        // The character being added sits at the right edge, the one being
        // taken away at the left.
        const active = phase === "erase" ? edge : edge - 1;

        return (
          <p key={line}>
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
    </div>
  );
}
