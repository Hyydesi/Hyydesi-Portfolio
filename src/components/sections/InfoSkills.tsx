"use client";

import type { CSSProperties } from "react";
import { BLOCK_MS, BLOCK_STAGGER_MS } from "@/components/BlockReveal";
import { ScrambleOnHover } from "@/components/ScrambleText";
import { TypeOn, typedBy } from "@/components/TypeOn";
import { useIntroSettled } from "@/components/useIntroSettled";
import { useSectionShown } from "@/components/sections/InfoSections";
import { skills } from "@/data/site";

/**
 * /info's third section (Figma 319:12230): a line on what Hyydesi does, set
 * large with its first line indented, and under it the skills in three
 * columns, each a head over a stack of grey tags.
 *
 * It enters the first time it is opened: the line types itself on, and as it
 * nears its end the tags come in with the site's block reveal — a white bar
 * grows across each tag from its right end, the tag switches on under it and
 * the bar draws back — down each column, the columns a beat apart. The three
 * heads are simply there.
 *
 * Hovered, a tag's words churn and settle again (ScrambleOnHover).
 */

/** When the line starts typing, in ms after the section is opened: as the slide in settles. */
const INTRO_AT = 300;
const INTRO_STEP = 14;
/** The tags start this far before the line is finished. */
const TAGS_OVERLAP = 700;
const TAG_STAGGER = BLOCK_STAGGER_MS;
const COLUMN_STAGGER = 150;

const TAGS_AT = typedBy(skills.intro, INTRO_AT, INTRO_STEP) - TAGS_OVERLAP;

/** Where the skills sit on the old /info stage, beside the profile. */
const STAGE_BOX = "max-lg:order-5 lg:absolute lg:top-[7.292cqw] lg:left-[24.236%] lg:w-[73.125%]";

export function InfoSkills({ className = STAGE_BOX }: { className?: string } = {}) {
  const shown = useSectionShown();
  const settled = useIntroSettled();
  const play = shown && settled;

  return (
    <div className={`flex flex-col gap-10 lg:gap-[4.167cqw] ${className}`}>
      <p
        data-typing={play ? "" : undefined}
        style={{ "--enter": `${INTRO_AT}ms` } as CSSProperties}
        className="font-sans text-[24px] leading-[1.35] font-medium tracking-[-0.02em] text-graphite lg:w-[89.216%] lg:indent-[5.417cqw] lg:text-[2.222cqw]"
      >
        <TypeOn text={skills.intro} step={INTRO_STEP} />
      </p>

      {/* The columns are as wide as Figma draws them, 252, 216 and 290, 80 apart. */}
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[17.5cqw_15cqw_20.139cqw] lg:gap-[5.556cqw]">
        {skills.groups.map((group, column) => (
          <div key={group.title} className="flex flex-col gap-4 lg:gap-[1.667cqw]">
            <h3 className="font-sans text-[16px] leading-[24px] font-semibold text-ink lg:text-[1.111cqw] lg:leading-[1.667cqw]">
              {group.title}
            </h3>
            <ul className="flex flex-col items-start gap-1.5 lg:gap-[0.417cqw]">
              {group.items.map((item, row) => (
                <Tag
                  key={item}
                  text={item}
                  play={play}
                  delay={TAGS_AT + column * COLUMN_STAGGER + row * TAG_STAGGER}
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
        className="block bg-rule px-2 py-0.5 font-sans text-[14px] leading-[24px] whitespace-nowrap text-ink lg:px-[0.556cqw] lg:py-[0.139cqw] lg:text-[0.972cqw] lg:leading-[1.667cqw]"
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
