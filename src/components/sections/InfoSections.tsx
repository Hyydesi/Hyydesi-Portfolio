"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { RevealText } from "@/components/Reveal";
import { info, site } from "@/data/site";

type SectionId = (typeof info.sections)[number]["id"];

/** Figma sets the display lines at 80 with -3.2 tracking. */
const DISPLAY = "font-display text-[56px] tracking-[-0.04em] lg:text-[5.556cqw]";
const SMALL = "font-sans text-[14px] leading-normal font-bold uppercase lg:text-[0.972cqw]";

/**
 * What the lettering along the foot reads on each section, left and right:
 * About pairs with the name, the work history carries its years on their own
 * (Figma 319:12096), the skills their two halves (Figma 319:12230), and the
 * tools their word alone (Figma 319:12273). A section not listed reads its
 * label and the name.
 */
const FOOT: Partial<Record<SectionId, [string, string | null]>> = {
  about: ["About", site.name],
  experiences: ["2022-2026", null],
  skills: ["Skills", "Design × Build"],
  tools: ["Tools", null],
};

/**
 * Whether the section around it has been opened yet. Every section is on the
 * page from the start, hidden, so one with an entrance of its own reads this
 * to hold it until it is first shown, rather than playing it unseen.
 */
const SectionShown = createContext(true);

export function useSectionShown() {
  return useContext(SectionShown);
}

/**
 * A scroll is one gesture until the wheel has been still this long — a
 * trackpad's coast included — and moves the page on at most one section.
 */
const GESTURE_GAP_MS = 250;
/** How far a gesture has to go, in wheel pixels, before it changes section. */
const GESTURE_PX = 40;
/** A change of section, played as the page scrolling on by a screen. */
const SLIDE_MS = 900;
const SLIDE_EASE = "cubic-bezier(0.65, 0, 0.35, 1)";

const order = (id: SectionId) => info.sections.findIndex((section) => section.id === id);

/**
 * The parts of /info that change with the section: the index down the left,
 * whichever section is open, and the lettering along the foot, which names
 * the section.
 *
 * On the stage the wheel walks through the sections in order, one per
 * gesture. A section that scrolls inside itself (the Experiences' cards, which
 * mark their box `data-section-scroll`) keeps the wheel until it is at that
 * end already when a gesture starts; only then does the gesture move on.
 *
 * However it is changed, the section doesn't cut: the open one slides up off
 * the stage as the next comes up from below, as a scroll would carry them —
 * or down, going back. Every section stays on the page, hidden and inert
 * while another is open, so one coming back is there whole as it slides in
 * rather than starting its entrance over; and a section that scrolls inside
 * itself is met at the end it is entered from, its top going down and its
 * foot coming back up.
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
  const index = order(active);
  // The section on its way out, and which way the stage is going.
  const [leaving, setLeaving] = useState<{ id: SectionId; down: boolean } | null>(null);
  // Read by the wheel handler, which is set up once.
  const activeRef = useRef(active);
  const wrappers = useRef<Partial<Record<SectionId, HTMLDivElement | null>>>({});
  // Every section opened so far; once shown, a section stays shown.
  const [shown, setShown] = useState<ReadonlySet<SectionId>>(() => new Set([active]));
  if (!shown.has(active)) setShown(new Set(shown).add(active));

  const go = useCallback((next: SectionId) => {
    const from = activeRef.current;
    if (next === from) return;
    activeRef.current = next;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLeaving({ id: from, down: order(next) > order(from) });
    }
    setActive(next);
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setLeaving(null), SLIDE_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  // The section coming in is met at the end it is entered from.
  useLayoutEffect(() => {
    const box = wrappers.current[active]?.querySelector<HTMLElement>("[data-section-scroll]");
    if (!box || !leaving) return;
    box.scrollTop = leaving.down ? 0 : box.scrollHeight;
  }, [active, leaving]);

  useEffect(() => {
    const stage = window.matchMedia("(min-width: 64rem)");
    let last = 0;
    let travelled = 0;
    let spent = false;
    // Whether the open section could be left upward and downward when this
    // gesture began.
    let free = { up: true, down: true };

    const ends = () => {
      const box = document.querySelector<HTMLElement>("[data-section-active] [data-section-scroll]");
      if (!box) return { up: true, down: true };
      return {
        up: box.scrollTop <= 1,
        down: box.scrollTop + box.clientHeight >= box.scrollHeight - 1,
      };
    };
    // The nearest section that can be opened, that way from the open one.
    const step = (by: 1 | -1) => {
      for (let i = order(activeRef.current) + by; i >= 0 && i < info.sections.length; i += by) {
        if (info.sections[i].ready) return info.sections[i].id;
      }
      return null;
    };

    const onWheel = (event: WheelEvent) => {
      if (!stage.matches) return;
      const now = performance.now();
      if (now - last > GESTURE_GAP_MS) {
        travelled = 0;
        spent = false;
        free = ends();
      }
      last = now;
      // The rest of a gesture that has changed section is swallowed, so its
      // coast doesn't go on to scroll the section it opened.
      if (spent) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      travelled += event.deltaY;
      const by = travelled > GESTURE_PX && free.down ? 1 : travelled < -GESTURE_PX && free.up ? -1 : 0;
      const next = by ? step(by) : null;
      if (!next) return;
      spent = true;
      event.preventDefault();
      event.stopImmediatePropagation();
      go(next);
    };

    // Not passive: swallowing a gesture's coast has to stop the box's own
    // scrolling too, not just the handlers after this one.
    window.addEventListener("wheel", onWheel, { capture: true, passive: false });
    return () => window.removeEventListener("wheel", onWheel, { capture: true });
  }, [go]);

  const [word, right] = FOOT[active] ?? [info.sections[index].label, site.name];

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
                  onClick={() => go(section.id)}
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

      {/* Every section, the open one shown and, while it changes, the one
          going. On the stage each fills it, so the pair can slide by a screen,
          cut off under the site links so nothing passes over them; below `lg`
          the open one's wrapper steps out of the way of the stacked layout. */}
      <div
        className="max-lg:contents lg:pointer-events-none lg:absolute lg:inset-0"
        style={leaving ? { clipPath: "inset(5.139cqw 0 0 0)" } : undefined}
      >
        {info.sections
          .filter((section) => panels[section.id])
          .map(({ id }) => {
            const open = id === active;
            const out = id === leaving?.id;
            const motion = !leaving || (!open && !out)
              ? null
              : out
                ? leaving.down
                  ? "info-section-out-to-top"
                  : "info-section-out-to-bottom"
                : leaving.down
                  ? "info-section-in-from-below"
                  : "info-section-in-from-above";
            return (
              <div
                key={id}
                ref={(el) => {
                  wrappers.current[id] = el;
                }}
                data-section-active={open ? "" : undefined}
                inert={!open}
                className={
                  open
                    ? "max-lg:contents lg:absolute lg:inset-0 lg:[&>*]:pointer-events-auto"
                    : `max-lg:hidden lg:absolute lg:inset-0 ${out ? "" : "lg:invisible"}`
                }
                style={motion ? { animation: `${motion} ${SLIDE_MS}ms ${SLIDE_EASE} both` } : undefined}
              >
                <SectionShown.Provider value={shown.has(id)}>{panels[id]}</SectionShown.Provider>
              </div>
            );
          })}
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
        {right ? (
          <RevealText
            key={right}
            as="span"
            text={right}
            delay={footAt + 150}
            bar="bg-white"
            duration={headingMs}
          />
        ) : null}
      </p>
    </>
  );
}
