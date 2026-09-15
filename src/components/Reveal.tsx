"use client";

import type { CSSProperties, ReactNode } from "react";
import { BlockReveal } from "./BlockReveal";
import { useInView } from "./useInView";
import { useIntroSettled } from "./useIntroSettled";

/**
 * The two entrances the rest of the site already uses, set off as a piece
 * comes into view — and not before the intro, a page hand-over or a plate
 * growing into its page has cleared, so nothing plays unseen underneath.
 *
 * `RevealText` is the /work headlines' block reveal: a bar wipes across each
 * line and the words switch on under it. `RevealBlock` is the rails' and the
 * plates' mask: the box opens upward from its bottom edge while what is in it
 * rises into place.
 */

type TextTag = "p" | "h1" | "h2" | "span" | "li" | "dt" | "dd";

export function RevealText({
  text,
  as = "p",
  className,
  style,
  delay = 0,
  bar = "bg-navy",
}: {
  text: string;
  as?: TextTag;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  /** The bar's colour — white over a picture, where navy would vanish. */
  bar?: string;
}) {
  const [ref, inView] = useInView<HTMLParagraphElement>();
  const settled = useIntroSettled();
  // Every tag in the union takes the same props; one stands in for the rest.
  const Tag = as as "p";

  return (
    <Tag ref={ref} className={className} style={style}>
      <BlockReveal text={text} play={inView && settled} delay={delay} barClassName={bar} />
    </Tag>
  );
}

const MASK_MS = 1100;
const MASK_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

export function RevealBlock({
  children,
  className,
  style,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  delay?: number;
}) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const settled = useIntroSettled();
  const play = inView && settled;

  return (
    <div
      ref={ref}
      className={className}
      style={{
        ...style,
        ...(play
          ? { animation: `rail-mask ${MASK_MS}ms ${MASK_EASE} ${delay}ms both` }
          : { clipPath: "inset(100% 0 0 0)" }),
      }}
    >
      <div
        className="size-full"
        style={
          play
            ? { animation: `rail-rise ${MASK_MS}ms ${MASK_EASE} ${delay}ms both` }
            : { transform: "translateY(40%)" }
        }
      >
        {children}
      </div>
    </div>
  );
}
