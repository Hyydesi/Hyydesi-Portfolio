"use client";

import { useRef, useState } from "react";
import { BLOCK_MS, BLOCK_STAGGER_MS } from "@/components/BlockReveal";
import { ScrambleOnHover } from "@/components/ScrambleText";
import { ScrollRevealText, useSweptIn } from "@/components/ScrollRevealText";
import { skills } from "@/data/site";

/**
 * /info's third section (Figma 319:12230): a line on what Hyydesi does, set
 * large with its first line indented, and under it the skills in three
 * columns, each a head over a stack of grey tags.
 *
 * The line surfaces letter by letter as it climbs the page (the About's
 * sweep, as the tools' line does), and once it is all in the tags come in
 * with the site's block reveal — a white bar grows across each tag from its
 * right end, the tag switches on under it and the bar draws back — down each
 * column, the columns a beat apart. The three heads are simply there.
 *
 * Hovered, a tag's words churn and settle again (ScrambleOnHover).
 */

const TAG_STAGGER = BLOCK_STAGGER_MS;
const COLUMN_STAGGER = 150;

/** Where the skills sit on the old /info stage, beside the profile. */
const STAGE_BOX = "max-lg:order-5 lg:absolute lg:top-[7.292cqw] lg:left-[24.236%] lg:w-[73.125%]";

export function InfoSkills({ className = STAGE_BOX }: { className?: string } = {}) {
  const lineRef = useRef<HTMLParagraphElement>(null);
  // The tags wait for the line's last letter to come all the way up.
  const [play, setPlay] = useState(false);
  useSweptIn(lineRef, () => setPlay(true));

  return (
    <div className={`flex flex-col gap-10 lg:gap-[4.167cqw] ${className}`}>
      <p
        ref={lineRef}
        className="font-sans text-[24px] leading-[1.15] font-medium tracking-[-0.02em] text-graphite tab:text-[36px] lg:w-[89.216%] lg:indent-[5.417cqw] lg:text-[2.222cqw]"
      >
        <ScrollRevealText text={skills.intro} variant="sweep" />
      </p>

      {/* The columns are as wide as Figma draws them, 252, 216 and 290, 80 apart. */}
      <div className="flex flex-col gap-8 tab:grid tab:grid-cols-[auto_auto_auto] tab:justify-between tab:gap-3 lg:grid lg:grid-cols-[17.5cqw_15cqw_20.139cqw] lg:gap-[5.556cqw]">
        {skills.groups.map((group, column) => (
          <div key={group.title} className="flex flex-col gap-4 lg:gap-[1.667cqw]">
            <h3 className="font-sans text-[16px] leading-[24px] font-bold text-ink tab:text-[18px] lg:text-[max(1.111cqw,var(--type-min,0px))] lg:leading-[1.667cqw]">
              {group.title}
            </h3>
            <ul className="flex flex-col items-start gap-1.5 lg:gap-[0.417cqw]">
              {group.items.map((item, row) => (
                <Tag
                  key={item}
                  text={item}
                  play={play}
                  delay={column * COLUMN_STAGGER + row * TAG_STAGGER}
                />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * One tag under the block reveal, its bar the tag's whole box rather than the
 * glyphs, so the grey comes on with the words. The same keyframes as
 * BlockReveal (`block-bar`, `block-text` in globals.css).
 */
function Tag({ text, play, delay }: { text: string; play: boolean; delay: number }) {
  return (
    <li className="relative">
      <ScrambleOnHover
        text={text}
        className="block bg-rule px-2 py-0.5 font-sans text-[14px] leading-[24px] whitespace-nowrap text-ink lg:px-[0.556cqw] lg:py-[0.139cqw] lg:text-[max(0.972cqw,var(--type-min,0px))] lg:leading-[1.667cqw]"
        style={play ? { animation: `block-text ${BLOCK_MS}ms linear ${delay}ms both` } : { opacity: 0 }}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-white"
        style={
          play
            ? { animation: `block-bar ${BLOCK_MS}ms ${delay}ms both` }
            : { clipPath: "inset(0 0 0 100%)" }
        }
      />
    </li>
  );
}
