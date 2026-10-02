"use client";

import Image from "next/image";
import { type ReactNode, useState } from "react";
import { RevealText } from "@/components/Reveal";
import { info, site } from "@/data/site";

type SectionId = (typeof info.sections)[number]["id"];

/** Figma sets the display lines at 80 with -3.2 tracking. */
const DISPLAY = "font-display text-[56px] tracking-[-0.04em] lg:text-[5.556cqw]";
const SMALL = "font-sans text-[14px] leading-normal font-bold uppercase lg:text-[0.972cqw]";

/**
 * What the lettering along the foot reads on each section, and whether the
 * name goes with it: About pairs with the name, the work history carries its
 * years on their own (Figma 319:12096).
 */
const FOOT: Partial<Record<SectionId, [string, boolean]>> = {
  about: ["About", true],
  experiences: ["2022-2026", false],
};

/**
 * How far along the bar is filled, and so where the marker over it points:
 * 91 of 252 on the first section, as Figma draws it, and an even step from
 * there to full on the last.
 */
const progressFor = (index: number) =>
  (91 + (index * (252 - 91)) / (info.sections.length - 1)) / 252;

/**
 * The parts of /info that change with the section: the index down the left,
 * whichever section is open, the bar under the index, and the lettering along
 * the foot, which names the section.
 *
 * The sections themselves are drawn by the page and handed in, so each can
 * stay a server component where it has no reason not to be.
 */
export function InfoSections({
  panels,
  headingMs,
  footAt,
}: {
  panels: Partial<Record<SectionId, ReactNode>>;
  /** The lettering's bar, as slow as the page's other headings. */
  headingMs: number;
  footAt: number;
}) {
  const [active, setActive] = useState<SectionId>("about");
  const index = info.sections.findIndex((section) => section.id === active);
  const progress = progressFor(index);
  const [word, withName] = FOOT[active] ?? [info.sections[index].label, true];

  return (
    <>
      {/* The section index. The open one is picked out; the ones not written
          yet are listed but can't be opened. */}
      <ol
        aria-label="Sections"
        className={`${SMALL} flex flex-col gap-1.5 max-lg:order-4 lg:absolute lg:top-[13.75cqw] lg:left-[0.833%] lg:w-[18.056%] lg:gap-[0.417cqw]`}
      >
        {info.sections.map((section, i) => {
          const current = section.id === active;
          // Set on the row itself: a button doesn't inherit the list's caps,
          // which Tailwind's reset turns off on form controls.
          const look = `flex w-full justify-between px-2 text-left uppercase lg:px-[0.556cqw] ${
            current ? "bg-graphite text-sand" : "text-faint"
          }`;
          const label = (
            <>
              <span className="w-[30px] lg:w-[2.083cqw]">[{i + 1}]</span>
              <span>{section.label}</span>
            </>
          );
          return (
            <li key={section.id}>
              {section.ready ? (
                <button
                  type="button"
                  aria-current={current ? "true" : undefined}
                  onClick={() => setActive(section.id)}
                  className={`${look} transition-colors duration-300 ${
                    current ? "" : "hover:text-graphite"
                  }`}
                >
                  {label}
                </button>
              ) : (
                <span className={look}>{label}</span>
              )}
            </li>
          );
        })}
      </ol>

      {panels[active]}

      {/* The progress bar and its marker (Figma y 622 and 600), placed from
          the foot. */}
      <div
        aria-hidden
        className="relative hidden lg:absolute lg:bottom-[8.681cqw] lg:left-[0.833%] lg:block lg:h-[0.208cqw] lg:w-[17.5cqw]"
      >
        <div className="absolute inset-0 bg-grey opacity-60" />
        <div
          className="absolute inset-y-0 left-0 bg-navy transition-[width] duration-700 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
        {/* The marker's tip sits over the end of the fill. */}
        <span
          className="absolute bottom-[0.972cqw] h-[0.764cqw] w-[0.972cqw] -translate-x-1/2 -scale-y-100 transition-[left] duration-700 ease-out"
          style={{ left: `${progress * 100}%` }}
        >
          <span className="absolute inset-x-[6.7%] top-0 bottom-1/4">
            <Image src="/assets/info-marker.svg" alt="" fill className="max-w-none" />
          </span>
        </span>
      </div>

      {/* The section's name and the person's across the foot, white laid over
          the page, up to the strip. */}
      <p
        aria-hidden
        className={`${DISPLAY} hidden leading-normal text-white mix-blend-overlay lg:absolute lg:bottom-0 lg:left-0 lg:flex lg:w-[98.472%] lg:justify-between lg:px-[1.111cqw] lg:py-[0.556cqw]`}
      >
        <RevealText
          key={word}
          as="span"
          text={word}
          delay={footAt}
          bar="bg-white"
          duration={headingMs}
        />
        {withName ? (
          <RevealText
            as="span"
            text={site.name}
            delay={footAt + 150}
            bar="bg-white"
            duration={headingMs}
          />
        ) : null}
      </p>
    </>
  );
}
