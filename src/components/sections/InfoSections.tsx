"use client";

import {
  type CSSProperties,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { RevealText } from "@/components/Reveal";
import { useIntroSettled } from "@/components/useIntroSettled";
import { useDragScroll } from "@/components/useDragScroll";
import { info, site } from "@/data/site";

type SectionId = (typeof info.sections)[number]["id"];

/** Figma sets the display lines at 80 with -3.2 tracking. */
const DISPLAY =
  "font-display text-[56px] tracking-[-0.04em] lg:text-[5.556cqw]";
const SMALL =
  "font-sans text-[14px] leading-normal font-bold uppercase lg:text-[0.833cqw] lg:leading-[1.181cqw]";

/**
 * What the lettering along the foot reads on each section, left and right:
 * About reads its word alone, the grey panel now standing where the name was
 * (Figma 692:62884), the work history carries its years on their own
 * (Figma 319:12096), the skills their two halves (Figma 319:12230), and the
 * tools their word alone (Figma 319:12273). A section not listed reads its
 * label and the name.
 */
const FOOT: Partial<Record<SectionId, [string, string | null]>> = {
  about: ["About", null],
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
/**
 * A box that is already at its end tells a coast from a fresh push by the
 * wheel's steps since it got there: a coast only ever dies away, so steps that
 * hold up or grow again, at least this big, are the reader pushing on — a new
 * swipe started over the old one's coast, or a mouse wheel still turning.
 * Read over two runs of PUSH_RUN steps, the later against the earlier.
 */
const PUSH_RUN = 3;
const PUSH_PX = 8;
/** A change of section, played as the page scrolling on by a screen. */
const SLIDE_MS = 900;
const SLIDE_EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
/** The tabs open one after another, left to right, as the page comes in. */
const INDEX_AT = 100;
const INDEX_STEP = 80;

/**
 * The box the open section scrolls inside, if it has one with anywhere to go.
 * One whose cards all fit is left in one scroll, like a section without one.
 */
function openScroller() {
  const box = document.querySelector<HTMLElement>(
    "[data-section-active] [data-section-scroll]",
  );
  return box && box.scrollHeight - box.clientHeight > 1 ? box : null;
}

const order = (id: SectionId) =>
  info.sections.findIndex((section) => section.id === id);

/**
 * The parts of /info that change with the section: the index across the top,
 * whichever section is open, and the lettering along the foot, which names
 * the section.
 *
 * On the stage the tabs behind the open section are full and the ones ahead
 * empty. A section that scrolls inside itself (the Experiences' cards and the
 * tools, which mark their box `data-section-scroll`) fills its tab as the box
 * scrolls, and the wheel runs through it before moving on; one that doesn't
 * (About, Skills) is all on screen at once, so a single scroll moves on from
 * it. A box keeps the wheel until it is
 * at that end already when a gesture starts, so its own coast doesn't carry
 * the reader past it; only then does the gesture move on. Or, since a gesture
 * only ends once the wheel is still, until the wheel pushes on past the end
 * rather than coasting into it (PUSH_RUN).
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
  const [leaving, setLeaving] = useState<{
    id: SectionId;
    down: boolean;
  } | null>(null);
  // Read by the wheel handler, which is set up once.
  const activeRef = useRef(active);
  const wrappers = useRef<Partial<Record<SectionId, HTMLDivElement | null>>>(
    {},
  );
  // Every section opened so far; once shown, a section stays shown.
  const [shown, setShown] = useState<ReadonlySet<SectionId>>(
    () => new Set([active]),
  );
  if (!shown.has(active)) setShown(new Set(shown).add(active));

  // How far through the open section's box the reader is, 0 to 1: its tab's
  // fill. A section without one has nothing to go through.
  const [progress, setProgress] = useState(0);
  const measure = useCallback(() => {
    const box = openScroller();
    setProgress(box ? box.scrollTop / (box.scrollHeight - box.clientHeight) : 0);
  }, []);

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
    const box = wrappers.current[active]?.querySelector<HTMLElement>(
      "[data-section-scroll]",
    );
    if (box && leaving) box.scrollTop = leaving.down ? 0 : box.scrollHeight;
    measure();
  }, [active, leaving, measure]);

  // And the tab follows a box as it scrolls, however it is scrolled.
  useEffect(() => {
    let frame = 0;
    const onScroll = (event: Event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (!target.matches("[data-section-active] [data-section-scroll]")) return;
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          measure();
        });
    };
    // Scrolls don't bubble; caught on the way down instead.
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  useEffect(() => {
    const stage = window.matchMedia("(min-width: 64rem)");
    let last = 0;
    let travelled = 0;
    let spent = false;
    // Whether the open section could be left upward and downward when this
    // gesture began.
    let free = { up: true, down: true };
    // The wheel's steps since the open box reached the end it is being pushed
    // against, to tell a push from a coast.
    let past: number[] = [];

    const ends = () => {
      const box = openScroller();
      // Nothing to scroll through: free to leave either way at once.
      if (!box) return { up: true, down: true };
      return {
        up: box.scrollTop <= 1,
        down: box.scrollTop + box.clientHeight >= box.scrollHeight - 1,
      };
    };
    // The nearest section that can be opened, that way from the open one.
    const step = (by: 1 | -1) => {
      for (
        let i = order(activeRef.current) + by;
        i >= 0 && i < info.sections.length;
        i += by
      ) {
        if (info.sections[i].ready) return info.sections[i].id;
      }
      return null;
    };

    const onWheel = (event: WheelEvent) => {
      if (!stage.matches) return;
      // Only once the stage fills the window: above it, on /info's opening
      // screen (InfoHero), the wheel is the page's.
      const host = document.querySelector("[data-info-stage]");
      if (host && Math.abs(host.getBoundingClientRect().top) > 1) return;
      const now = performance.now();
      if (now - last > GESTURE_GAP_MS) {
        travelled = 0;
        spent = false;
        free = ends();
        past = [];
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
      const by =
        travelled > GESTURE_PX && free.down
          ? 1
          : travelled < -GESTURE_PX && free.up
            ? -1
            : 0;
      let next = by ? step(by) : null;
      const box = openScroller();
      if (!next && box && event.deltaY !== 0) {
        // A box that wasn't at its end when the gesture began: moved on from
        // once it is there and the wheel is pushing on, not coasting.
        const down = event.deltaY > 0;
        const at = ends();
        if (down ? at.down : at.up) {
          if (past.length && past[past.length - 1] > 0 !== down) past = [];
          past.push(event.deltaY);
          if (past.length >= PUSH_RUN * 2) {
            const mean = (steps: number[]) =>
              steps.reduce((sum, d) => sum + Math.abs(d), 0) / steps.length;
            const late = mean(past.slice(-PUSH_RUN));
            const early = mean(past.slice(-PUSH_RUN * 2, -PUSH_RUN));
            if (late >= PUSH_PX && late >= early) next = step(down ? 1 : -1);
          }
        } else past = [];
      }
      if (!next) return;
      spent = true;
      event.preventDefault();
      event.stopImmediatePropagation();
      go(next);
    };

    // Not passive: swallowing a gesture's coast has to stop the box's own
    // scrolling too, not just the handlers after this one.
    window.addEventListener("wheel", onWheel, {
      capture: true,
      passive: false,
    });
    return () =>
      window.removeEventListener("wheel", onWheel, { capture: true });
  }, [go]);

  // The opening screen's list of sections opens one here, bringing the stage
  // up to fill the window first (InfoHero).
  useEffect(() => {
    const open = (event: Event) => {
      const id = (event as CustomEvent<SectionId>).detail;
      const host = document.querySelector<HTMLElement>("[data-info-stage]");
      if (host) window.scrollTo({ top: host.offsetTop, behavior: "smooth" });
      go(id);
    };
    window.addEventListener("info:open-section", open);
    return () => window.removeEventListener("info:open-section", open);
  }, [go]);

  const settled = useIntroSettled();

  const [word, right] = FOOT[active] ?? [info.sections[index].label, site.name];

  // Below `lg` the index is a row stuck to the top of the window; where it
  // would sit unstuck, so a change of section can bring the reader back to it.
  const indexRef = useDragScroll<HTMLOListElement>();
  const indexHomeRef = useRef<HTMLDivElement>(null);
  // And whether it has gone past that place and is riding the top of the
  // window, when a hairline under it keeps the page apart from it.
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const home = indexHomeRef.current;
    if (!home) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry)
        setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(home);
    return () => observer.disconnect();
  }, []);

  // Below `lg` every section is on the page, one under another, and the index
  // follows the reading: the open one is whichever section has reached the
  // foot of the index. A tap scrolls to the section rather than swapping it.
  const stage = useStage();
  useEffect(() => {
    if (stage) return;
    let frame = 0;
    const follow = () => {
      frame = 0;
      // On hydration `stage` reads false for a render even on a wide window,
      // where every section sits at the top and the last would be "reached".
      if (window.matchMedia("(min-width: 64rem)").matches) return;
      const line = (indexRef.current?.getBoundingClientRect().bottom ?? 0) + 24;
      let reached: SectionId | null = null;
      for (const section of info.sections) {
        const el = wrappers.current[section.id];
        if (el && el.getBoundingClientRect().top <= line) reached = section.id;
      }
      const next = reached ?? info.sections[0].id;
      if (next !== activeRef.current) {
        activeRef.current = next;
        setActive(next);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(follow);
    };
    follow();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [stage, indexRef]);

  // And the open one's name is kept in view along the row.
  useEffect(() => {
    if (stage) return;
    const row = indexRef.current;
    const item = row?.querySelector<HTMLElement>("[aria-current]");
    if (!row || !item) return;
    const left = item.offsetLeft - row.clientWidth / 2 + item.offsetWidth / 2;
    row.scrollTo({ left, behavior: "smooth" });
  }, [active, stage, indexRef]);

  const openSection = (id: SectionId) => {
    if (stage) {
      go(id);
      return;
    }
    const el = wrappers.current[id];
    if (!el) return;
    const under = indexRef.current?.offsetHeight ?? 0;
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY - under,
      behavior: "smooth",
    });
  };

  return (
    <>
      <div
        ref={indexHomeRef}
        aria-hidden
        className="h-0 max-lg:order-2 max-lg:-mb-10 lg:hidden"
      />
      {/* The section index (Figma 596:27047): five tabs in a row across the
          top, 1053 wide at 349,13, 8 apart, white with faint lettering, the open
          one's in ink. Each fills with graphite and sand from the left as its
          section is run through; the ones not written yet are listed but
          can't be opened. Below `lg` it takes the site
          links' place as a row that stays at the top of the window, and runs
          sideways under a finger or a dragging mouse — just the names there,
          the open one in ink, with no numbers and no block. */}
      <ol
        ref={indexRef}
        aria-label="Sections"
        data-typing={settled ? "" : undefined}
        style={{ "--enter": `${INDEX_AT}ms` } as CSSProperties}
        className={`${SMALL} no-scrollbar flex flex-col gap-1.5 max-lg:sticky max-lg:top-0 max-lg:z-20 max-lg:order-2 max-lg:-mx-3 max-lg:flex-row max-lg:overflow-x-auto max-lg:border-b max-lg:bg-canvas max-lg:px-3 max-lg:py-2 max-lg:transition-colors max-lg:duration-300 ${
          stuck ? "max-lg:border-rule" : "max-lg:border-transparent"
        } lg:absolute lg:top-[0.903cqw] lg:left-[24.236%] lg:z-10 lg:w-[73.125cqw] lg:flex-row lg:gap-[0.556cqw]`}
      >
        {info.sections.map((section, i) => {
          const current = section.id === active;
          // How much of the tab is filled: those behind the open one full,
          // those ahead empty.
          const fill = i < index ? 1 : i > index ? 0 : progress;
          // Set on the row itself: a button doesn't inherit the list's caps,
          // which Tailwind's reset turns off on form controls.
          const row = "flex w-full justify-between px-2 text-left whitespace-nowrap uppercase max-lg:gap-2 max-lg:py-2 lg:px-[0.833cqw] lg:py-[0.139cqw]";
          const look = `${row} ${
            current ? "text-strong lg:bg-white" : "text-faint lg:bg-white"
          }`;
          const label = (
            <>
              <span className="w-[30px] max-lg:hidden lg:w-[2.083cqw]">
                [{i + 1}]
              </span>
              <span>{section.label}</span>
            </>
          );
          return (
            <li
              key={section.id}
              className="enter-mask relative max-lg:shrink-0 lg:flex-1"
              style={{ "--mask-at": `${i * INDEX_STEP}ms` } as CSSProperties}
            >
              {section.ready ? (
                <button
                  type="button"
                  aria-current={current ? "true" : undefined}
                  onClick={() => openSection(section.id)}
                  className={`${look} transition-colors duration-300 ${
                    current ? "" : "hover:text-graphite"
                  }`}
                >
                  {label}
                </button>
              ) : (
                <span className={look}>{label}</span>
              )}
              {/* The fill: the tab again in graphite and sand, cut back from
                  the right to how far through the section the reader is. */}
              <span
                aria-hidden
                className={`${row} pointer-events-none absolute inset-0 bg-graphite text-sand transition-[clip-path] duration-300 ease-out max-lg:hidden`}
                style={{ clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      {/* Every section, the open one shown and, while it changes, the one
          going. On the stage each fills it, so the pair can slide by a screen,
          cut off under the site links so nothing passes over them; below `lg`
          they are all there, one under another, each its own column. */}
      <div
        className="max-lg:contents lg:pointer-events-none lg:absolute lg:inset-0"
        style={leaving ? { clipPath: "inset(5.139cqw 0 0 0)" } : undefined}
      >
        {info.sections
          .filter((section) => panels[section.id])
          .map(({ id }) => {
            const open = id === active;
            const out = id === leaving?.id;
            const motion =
              !leaving || (!open && !out)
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
                inert={stage && !open}
                className={`max-lg:order-5 max-lg:flex max-lg:flex-col max-lg:gap-10 max-lg:pt-6 lg:absolute lg:inset-0 ${
                  open
                    ? "lg:[&>*]:pointer-events-auto"
                    : out
                      ? ""
                      : "lg:invisible"
                }`}
                style={
                  motion
                    ? {
                        animation: `${motion} ${SLIDE_MS}ms ${SLIDE_EASE} both`,
                      }
                    : undefined
                }
              >
                <SectionShown.Provider value={!stage || shown.has(id)}>
                  {panels[id]}
                </SectionShown.Provider>
              </div>
            );
          })}
      </div>

      {/* The section's name at the foot of the left column's white panel
          (Figma 625:35926), in the page's own grey, 12 in from the panel's
          edge — shrunk to the panel's width where it is longer than that
          ("2022-2026"). */}
      <FootWord
        key={word}
        word={word}
        delay={footAt}
        duration={headingMs}
      />

      {/* And the person's name at the right of the foot, white laid over the
          page, up to the strip. */}
      <p
        aria-hidden
        className={`${DISPLAY} hidden leading-normal text-white mix-blend-overlay lg:absolute lg:bottom-0 lg:left-0 lg:flex lg:w-[98.472%] lg:justify-end lg:px-[1.111cqw] lg:py-[0.556cqw]`}
      >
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

/**
 * The section's word at the foot of the left panel: 80 in the display face,
 * its foot 13 off the page's, scaled down from its bottom-left corner when it
 * runs wider than the panel's 276 inside, so it never spills out over the
 * page, where its grey would vanish into the ground.
 */
function FootWord({
  word,
  delay,
  duration,
}: {
  word: string;
  delay: number;
  duration: number;
}) {
  const boxRef = useRef<HTMLParagraphElement>(null);
  const [fit, setFit] = useState(1);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const text = box?.firstElementChild as HTMLElement | null;
    if (!box || !text) return;
    const measure = () =>
      setFit(Math.min(1, box.clientWidth / Math.max(1, text.offsetWidth)));
    measure();
    // The panel's width, and the word's own once its face has loaded.
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(text);
    return () => observer.disconnect();
  }, []);

  return (
    <p
      ref={boxRef}
      aria-hidden
      className={`${DISPLAY} hidden leading-normal whitespace-nowrap text-canvas lg:absolute lg:bottom-[0.903cqw] lg:left-[1.667cqw] lg:block lg:w-[19.167cqw]`}
    >
      <span
        className="inline-block origin-bottom-left"
        style={fit < 1 ? { transform: `scale(${fit})` } : undefined}
      >
        <RevealText as="span" text={word} delay={delay} bar="bg-canvas" duration={duration} />
      </span>
    </p>
  );
}

/** Whether the window is wide enough for the stage (`lg`). */
function useStage() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(min-width: 64rem)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(min-width: 64rem)").matches,
    () => false,
  );
}
