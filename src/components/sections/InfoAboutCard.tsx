"use client";

import Image from "next/image";
import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { useIntroSettled } from "@/components/useIntroSettled";
import { aboutCard, aboutMarks } from "@/data/site";

/**
 * How fast the card rolls, in lines a second: slow enough to read along.
 */
const LINES_PER_S = 0.7;

/**
 * About's card on the right (Figma 610:35510): a white block, 319×493 at
 * 1062,95, the face at the top, then the heading in sand over the copy,
 * JetBrains Mono Bold 13/24.
 *
 * The copy is longer than the card, so the face, the heading and the copy
 * roll up through it like credits, slowly and on a loop: two copies stacked,
 * the pair sliding up by one and starting over, so the seam never shows. Each
 * copy opens 20 down, where Figma puts the face, and the top fade is that
 * deep, so the face starts in full view. They fade in at the foot and out at
 * the top, and hold while the cursor is on the card.
 * With reduced motion asked for, the card scrolls by hand instead.
 *
 * It waits for the page to be clear, then opens upward under a mask `at` ms
 * later, as the resume does, and only then starts to roll.
 */
export function InfoAboutCard({ at = 0 }: { at?: number }) {
  const { heading, copy } = aboutCard;
  const settled = useIntroSettled();

  // One copy's height, in lines, sets how long a run takes.
  const runRef = useRef<HTMLDivElement>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  useLayoutEffect(() => {
    const run = runRef.current;
    if (!run) return;
    const measure = () => {
      const line = parseFloat(getComputedStyle(run).lineHeight) || 24;
      setSeconds(run.offsetHeight / line / LINES_PER_S);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(run);
    return () => observer.disconnect();
  }, []);

  const block = (hidden: boolean, ref?: typeof runRef) => (
    <div
      ref={ref}
      aria-hidden={hidden || undefined}
      className="flex flex-col gap-5 pt-5 font-mono text-[13px] leading-[24px] font-bold lg:gap-[1.389cqw] lg:pt-[1.389cqw] lg:text-[0.903cqw] lg:leading-[1.667cqw]"
    >
      {/* Figma 618:35537: the face, 100 square at 20,20. */}
      <div className="relative size-[100px] lg:size-[6.944cqw]">
        <Image
          src="/assets/info-card-face.webp"
          alt={hidden ? "" : "Hyydesi Phan's face, cut out: a navy beanie and glasses pushed down the nose."}
          fill
          loading={hidden ? "lazy" : "eager"}
          sizes="(min-width: 64rem) 7vw, 100px"
          className="object-contain"
        />
      </div>
      {hidden ? (
        <p className={HEADING}>{heading}</p>
      ) : (
        <h2 className={HEADING}>{heading}</h2>
      )}
      <div className="text-strong [&>p+p]:mt-[24px] lg:[&>p+p]:mt-[1.667cqw]">
        {copy.map((paragraph) => (
          <p key={paragraph}>{highlight(paragraph)}</p>
        ))}
      </div>
    </div>
  );

  return (
    <div
      data-typing={settled ? "" : undefined}
      style={{ "--enter": `${at}ms` } as CSSProperties}
      className="card-roll-window enter-mask relative h-[493px] overflow-hidden bg-white px-5 max-lg:order-7 motion-reduce:overflow-y-auto lg:absolute lg:top-[6.597cqw] lg:left-[73.75cqw] lg:h-[34.236cqw] lg:w-[22.153cqw] lg:px-[1.389cqw]">
      <div className="h-full [mask-image:linear-gradient(transparent,black_20px,black_80%,transparent)] motion-reduce:h-auto motion-reduce:[mask-image:none] lg:[mask-image:linear-gradient(transparent,black_1.389cqw,black_80%,transparent)]">
        <div
          className={seconds && settled ? "card-roll" : undefined}
          style={
            seconds
              ? ({ "--roll-s": `${seconds}s`, animationDelay: `${at + 1100}ms` } as CSSProperties)
              : undefined
          }
        >
          {block(false, runRef)}
          <div className="motion-reduce:hidden">{block(true)}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * The phrases Home's About picks out (`aboutMarks`), here all alike: a sand
 * highlighter behind each, at its first appearance in its paragraph — no
 * pictures or voxel marks, and still, since the card is already rolling.
 */
const PHRASES = aboutMarks.map((mark) => (typeof mark === "string" ? mark : mark.text));
const PHRASE = new RegExp(
  `(${PHRASES.map((phrase) => phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
);

function highlight(paragraph: string) {
  const seen = new Set<string>();
  return paragraph.split(PHRASE).map((piece, i) => {
    // The split keeps each phrase at the odd places.
    if (i % 2 === 0 || seen.has(piece)) return piece;
    seen.add(piece);
    return (
      <mark key={i} className="bg-sand/45 px-[0.15em] text-strong box-decoration-clone">
        {piece}
      </mark>
    );
  });
}

/** Figma 610:35511: JetBrains Mono Bold 20, sand. */
const HEADING =
  "font-mono text-[20px] leading-[1.32] font-bold tracking-[-0.04em] whitespace-nowrap text-sand lg:text-[1.389cqw]";
