import type { CSSProperties } from "react";
import type { NameWord } from "@/data/heroName";

/**
 * One word of the hero's name (HYYDESI or PHAN, as Figma letters them), rolled
 * in letter by letter like a slot machine's reel — the roll the name has come
 * in with since it was lettered (after the "Media" heading on matvoyce.tv).
 *
 * Each letter is a reel of REEL copies of itself stacked a line apart under
 * it; the reel is turned up through the word's line, so the letter comes up
 * from under it and runs past three times before the last copy stops on the
 * line. The SVG's own box is the line: what is above or below it is cut off.
 * Until `play`, every letter waits out of sight under the line. `first` is
 * the index the word's first letter rolls at, so a second word carries on a
 * beat behind the first.
 *
 * It is drawn in `currentColor`, so its colour (and any change of it) comes
 * from the element around it.
 */

/** Copies on each reel, and the gap between them as a share of the line. */
const REEL = 4;
const GAP = 0.06;
/** Each letter sets off this long after the one before (the turn itself is 1.4s, in CSS). */
export const STAGGER_MS = 70;
export const TURN_MS = 1400;

export function HeroName({
  word,
  label,
  play,
  first = 0,
  className = "",
  style,
}: {
  word: NameWord;
  label: string;
  play: boolean;
  first?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const line = word.height * (1 + GAP);
  return (
    <svg
      viewBox={`0 0 ${word.width} ${word.height}`}
      role="img"
      aria-label={label}
      className={`block overflow-hidden ${className}`}
      style={style}
      fill="currentColor"
    >
      {word.letters.map((letter, i) => (
        <g
          key={i}
          className={play ? "name-reel" : undefined}
          style={
            play
              ? ({ animationDelay: `${(first + i) * STAGGER_MS}ms` } as CSSProperties)
              : { transform: `translateY(${line}px)` }
          }
        >
          {Array.from({ length: REEL }, (_, k) => (
            <path key={k} d={letter.d} transform={`translate(0 ${k * line})`} />
          ))}
        </g>
      ))}
    </svg>
  );
}
