import type { CSSProperties } from "react";
import { STAGGER_MS, TURN_MS } from "./HeroName";

/**
 * A line of text rolled in letter by letter like a slot machine's reel — the
 * roll the hero's name comes in with (HeroName), for any words. Each letter is
 * a reel of four copies of itself stacked a line apart under it, turned up
 * through the line so the letter runs past three times before the last copy
 * stops in place; each sets off a beat after the one before. Until `play`
 * every letter waits out of sight under the line. Spaces stay plain spaces.
 *
 * Its line is `1.2em`: set the font size on the element around it.
 */
export function ReelText({ text, play }: { text: string; play: boolean }) {
  let at = 0;
  return (
    <span aria-label={text} role="img" className="inline-block whitespace-pre">
      {Array.from(text).map((ch, i) => {
        if (ch === " ") return <span key={i}> </span>;
        const delay = at++ * STAGGER_MS;
        return (
          <span key={i} aria-hidden className="inline-block h-[1.2em] overflow-hidden align-top">
            <span
              className={`block ${play ? "text-reel" : ""}`}
              style={
                play
                  ? ({ animationDelay: `${delay}ms` } as CSSProperties)
                  : { transform: "translateY(1.272em)" }
              }
            >
              {Array.from({ length: 4 }, (_, k) => (
                <span key={k} className="block h-[1.2em] leading-[1.2em]" style={{ marginBottom: "0.072em" }}>
                  {ch}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** How long a line of `text` takes to roll all the way in, in ms. */
export const reeledBy = (text: string) => Math.max(0, text.replace(/ /g, "").length - 1) * STAGGER_MS + TURN_MS;
