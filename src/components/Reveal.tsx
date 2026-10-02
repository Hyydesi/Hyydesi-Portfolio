"use client";

import { type CSSProperties, type ReactNode, useState } from "react";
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

/**
 * A piece that skips its entrance and is simply there: always (`true`), or
 * only on a page that has just slid in from another project (`"slide"`),
 * where the slide kept the piece on screen the whole way and an entrance
 * would make it appear twice.
 */
export type Still = boolean | "slide";

function useStill(still: Still | undefined) {
  const [slid] = useState(
    () =>
      still === "slide" &&
      typeof document !== "undefined" &&
      document.documentElement.dataset.slide === "playing",
  );
  return still === true || slid;
}

export function RevealText({
  text,
  as = "p",
  className,
  style,
  delay = 0,
  bar = "bg-navy",
  duration,
  still,
}: {
  text: string;
  as?: TextTag;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  /** The bar's colour — white over a picture, where navy would vanish. */
  bar?: string;
  /** One line's run, where the default is too brisk for the page. */
  duration?: number;
  still?: Still;
}) {
  const [ref, inView] = useInView<HTMLParagraphElement>();
  const settled = useIntroSettled();
  const isStill = useStill(still);
  // Every tag in the union takes the same props; one stands in for the rest.
  const Tag = as as "p";

  return (
    <Tag ref={ref} className={className} style={style}>
      {isStill ? (
        text
      ) : (
        <BlockReveal
          text={text}
          play={inView && settled}
          delay={delay}
          barClassName={bar}
          duration={duration}
        />
      )}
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
  still,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  delay?: number;
  still?: Still;
}) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const settled = useIntroSettled();
  const isStill = useStill(still);
  const play = inView && settled;

  if (isStill) {
    return (
      <div ref={ref} className={className} style={style}>
        <div className="size-full">{children}</div>
      </div>
    );
  }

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
