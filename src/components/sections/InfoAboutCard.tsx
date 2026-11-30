"use client";

import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { useIntroSettled } from "@/components/useIntroSettled";
import { aboutCard } from "@/data/site";

/**
 * How fast the copy rolls, in body lines a second: slow enough to read along.
 */
const LINES_PER_S = 0.7;

/**
 * About's grey panel on the right (Figma 692:62961): #e5e5e5, from 949 across
 * to the strip and from 73 down to the foot, 40 in from its sides. In it the
 * heading in sand (Polestar 20), the opening sentence large (Polestar 24/31),
 * and the rest of the copy in Unica77 Bold 13/22 (Figma: JetBrains Mono).
 *
 * The copy is longer than the panel, so it rolls up through it like credits,
 * slowly and on a loop: two copies stacked, the pair sliding up by one and
 * starting over, so the seam never shows — with a good stretch of empty panel
 * between the end of one turn and the start of the next, so the copy reads
 * as starting again rather than running on. It fades in at the foot and out at
 * the top, and holds while the cursor is on the panel. With reduced motion
 * asked for, the panel scrolls by hand instead.
 *
 * It waits for the page to be clear, then opens upward under a mask `at` ms
 * later, as the resume does, and only then starts to roll.
 */
export function InfoAboutCard({ at = 0 }: { at?: number }) {
  const { heading, copy } = aboutCard;
  const settled = useIntroSettled();

  // The opening sentence stands on its own, large; the rest of its paragraph
  // and the others follow in the body.
  const [first, ...rest] = copy;
  const cut = first.indexOf(". ") + 1;
  const lead = first.slice(0, cut);
  const body = [first.slice(cut + 1), ...rest];

  // One copy's height, in body lines, sets how long a run takes.
  const runRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  useLayoutEffect(() => {
    const run = runRef.current;
    const text = bodyRef.current;
    if (!run || !text) return;
    const measure = () => {
      const line = parseFloat(getComputedStyle(text).lineHeight) || 22;
      setSeconds(run.offsetHeight / line / LINES_PER_S);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(run);
    return () => observer.disconnect();
  }, []);

  const block = (hidden: boolean, ref?: typeof runRef, textRef?: typeof bodyRef) => (
    <div
      ref={ref}
      aria-hidden={hidden || undefined}
      className="flex flex-col pt-8 pb-32 lg:pt-[2.778cqw] lg:pb-[11.111cqw]"
    >
      {hidden ? <p className={HEADING}>{heading}</p> : <h2 className={HEADING}>{heading}</h2>}
      <p className="mt-5 font-display text-[22px] leading-[1.29] normal-case text-strong lg:mt-[1.389cqw] lg:text-[1.667cqw] lg:leading-[2.153cqw]">
        {lead}
      </p>
      <div
        ref={textRef}
        className="mt-10 font-mono text-[13px] leading-[22px] font-bold text-strong lg:mt-[2.778cqw] lg:text-[0.903cqw] lg:leading-[1.528cqw] [&>p+p]:mt-[22px] lg:[&>p+p]:mt-[1.528cqw]"
      >
        {body.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </div>
  );

  return (
    <div
      data-typing={settled ? "" : undefined}
      style={{ "--enter": `${at}ms` } as CSSProperties}
      className="card-roll-window enter-mask relative h-[560px] overflow-hidden bg-[#e5e5e5] px-6 max-lg:order-7 motion-reduce:overflow-y-auto lg:absolute lg:top-[5.069cqw] lg:right-[1.667cqw] lg:bottom-0 lg:left-[65.903%] lg:h-auto lg:px-[2.778cqw]"
    >
      <div className="h-full [mask-image:linear-gradient(transparent,black_32px,black_82%,transparent)] motion-reduce:h-auto motion-reduce:[mask-image:none] lg:[mask-image:linear-gradient(transparent,black_2.222cqw,black_82%,transparent)]">
        <div
          className={seconds && settled ? "card-roll" : undefined}
          style={
            seconds
              ? ({ "--roll-s": `${seconds}s`, animationDelay: `${at + 1100}ms` } as CSSProperties)
              : undefined
          }
        >
          {block(false, runRef, bodyRef)}
          <div className="motion-reduce:hidden">{block(true)}</div>
        </div>
      </div>
    </div>
  );
}

/** Figma 692:62959: Polestar Bold 20, sand. */
const HEADING =
  "font-display text-[20px] leading-[1.2] normal-case text-sand lg:text-[1.389cqw]";
