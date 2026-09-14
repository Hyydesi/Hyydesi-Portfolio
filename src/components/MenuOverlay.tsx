"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { workProjects } from "@/data/projects";
import { navLinks, site } from "@/data/site";
import { BlockReveal } from "./BlockReveal";
import { LocalTimeBadge } from "./LocalTimeBadge";
import { SocialIcons } from "./SocialIcons";

/**
 * Menu (Figma 198:19943) — a navy sheet laid over the page with a margin of
 * canvas left showing around it: the destinations down the left in the display
 * face, Close top right, the project list on the right, and the clock, the
 * contact line and the socials along the foot.
 *
 * The sheet grows out of the navy square in the nav that opens it. It first
 * runs out sideways into a strip the width of the sheet, at the square's own
 * height, and then opens downward to its full size; closing folds it back the
 * other way. That is all one clip, set frame by frame from the square's box to
 * the sheet's — see the layout effect in the component.
 *
 * Once the sheet is open the words arrive with the same block reveal as the
 * /work headlines, one after another. Closing takes the words away at once and
 * lets the sheet do the leaving.
 *
 * Every size is in `cqw` of the window, which is Figma's 1440 frame, so the
 * composition scales rather than reflows. Below `lg` the project list drops
 * out and the rest stacks.
 */

const OPEN_MS = 1300;
const CLOSE_MS = 1000;

/** When the first words start, as the sheet finishes opening… */
const WORDS_AT = 1150;
/** …and how far behind the one before it each next piece starts. */
const WORDS_STAGGER = 70;

/** The rows on the right (198:20032…) — the first five projects. */
const MENU_PROJECTS = workProjects.slice(0, 5);

type Phase = "closed" | "opening" | "closing";

/**
 * Where the sheet starts from: the nav's menu square, as insets from the
 * sheet's own box. A fixed box already stops at the window's scrollbar, so the
 * insets are taken against the width inside it, not the window's.
 */
type Frame = { top: number; right: number; bottom: number; left: number };
const NO_FRAME: Frame = { top: 18, right: 18, bottom: 0, left: 0 };

/** The sheet itself: 16 in from the window's top and sides, 44 short of its foot. */
const SHEET: Frame = { top: 16, right: 16, bottom: 44, left: 16 };

function measureFrame(): Frame {
  const width = document.documentElement.clientWidth;
  const height = window.innerHeight;
  const square = document.querySelector('[data-site-nav] [aria-label="Open menu"] span');
  const box = square?.getBoundingClientRect() ?? new DOMRect(width - 38, 18, 20, 20);
  return {
    top: box.top,
    right: width - box.right,
    bottom: height - box.bottom,
    left: box.left,
  };
}

/**
 * A cubic-bezier timing function, solved the way CSS solves one: find the
 * curve's parameter for the elapsed fraction, then read off its progress.
 */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const along = (a: number, b: number, t: number) =>
    3 * a * (1 - t) ** 2 * t + 3 * b * (1 - t) * t ** 2 + t ** 3;
  const slope = (a: number, b: number, t: number) =>
    3 * a * (1 - t) ** 2 + 6 * (b - a) * (1 - t) * t + 3 * (1 - b) * t ** 2;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const d = slope(x1, x2, t);
      if (Math.abs(d) < 1e-6) break;
      t = Math.min(1, Math.max(0, t - (along(x1, x2, t) - x) / d));
    }
    return along(y1, y2, t);
  };
}

/**
 * Each leg eases in only a little and out a long way. A steep in-out curve held
 * the square still for its first beat and then whipped the strip across the
 * window in a handful of frames, so it read as a bar appearing from nowhere
 * rather than the square stretching; this one is moving from the first frame.
 */
const EASE = cubicBezier(0.4, 0, 0.2, 1);

/**
 * The clip's clock never moves on more than about one frame per frame drawn.
 * The page is at its busiest the moment the menu opens or closes — every word
 * in it is being set up or taken down — and a clock that kept real time would
 * spend that stall invisibly, so the first frame anyone saw would already be a
 * wide strip. Held to this, a stall slows the stretch down instead of skipping it.
 */
const MAX_STEP_MS = 34;

/**
 * The clip `ms` into a run through three boxes — the first half of the time
 * from the first to the second, the rest from the second to the third.
 */
function clipAt(legs: readonly [Frame, Frame, Frame], ms: number, duration: number) {
  const half = duration / 2;
  const leg = ms < half ? 0 : 1;
  const k = EASE(Math.min(1, (ms - leg * half) / half));
  const from = legs[leg];
  const to = legs[leg + 1];
  const edge = (side: keyof Frame) => `${from[side] + (to[side] - from[side]) * k}px`;
  return `inset(${edge("top")} ${edge("right")} ${edge("bottom")} ${edge("left")} round 4px)`;
}

export function MenuOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("closed");
  const [frame, setFrame] = useState<Frame>(NO_FRAME);

  useEffect(() => {
    if (open) {
      setFrame(measureFrame());
      setPhase("opening");
      return;
    }
    setPhase((current) => (current === "closed" ? current : "closing"));
  }, [open]);

  // The page stays put while the menu is up. It is held by refusing the ways it
  // would scroll rather than with `overflow: hidden`, which takes the scrollbar
  // away and shifts the whole page — the nav's square with it — sideways into
  // the space it leaves.
  useEffect(() => {
    if (!open) return;
    const y = window.scrollY;
    const scrollKeys = new Set([" ", "PageUp", "PageDown", "Home", "End", "ArrowUp", "ArrowDown"]);
    const inSheet = (target: EventTarget | null) =>
      target instanceof Element && target.closest(".menu-sheet") !== null;
    const stop = (e: Event) => {
      if (!inSheet(e.target)) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      const onControl =
        e.target instanceof Element && e.target.closest("a, button, input, textarea") !== null;
      if (scrollKeys.has(e.key) && !onControl) e.preventDefault();
    };
    const hold = () => {
      if (window.scrollY !== y) window.scrollTo(0, y);
    };
    const active = { passive: false } as AddEventListenerOptions;
    window.addEventListener("wheel", stop, active);
    window.addEventListener("touchmove", stop, active);
    window.addEventListener("scroll", hold);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", stop, active);
      window.removeEventListener("touchmove", stop, active);
      window.removeEventListener("scroll", hold);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const sheetRef = useRef<HTMLDivElement>(null);

  // The clip, written straight onto the sheet every frame. The first one is
  // laid on here, before the browser paints the render that shows the sheet,
  // so the first thing anyone sees is the square itself. Opening runs out
  // sideways into a strip at the square's height and then down to the sheet;
  // closing folds up to the strip and then back in to the square.
  useLayoutEffect(() => {
    const el = sheetRef.current;
    if (!el || phase === "closed") return;
    const strip: Frame = {
      top: frame.top,
      right: SHEET.right,
      bottom: frame.bottom,
      left: SHEET.left,
    };
    const legs = phase === "opening" ? ([frame, strip, SHEET] as const) : ([SHEET, strip, frame] as const);
    const duration = phase === "opening" ? OPEN_MS : CLOSE_MS;

    // Closing is over when the fold is, not after a fixed time. The clock
    // above can run slow, and a timer keeping real time would hide the sheet
    // before it had folded back into the square.
    const finish = () => {
      if (phase === "closing") setPhase("closed");
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.clipPath = clipAt(legs, duration, duration);
      finish();
      return;
    }

    let ms = 0;
    let last = 0;
    let raf = 0;
    el.style.clipPath = clipAt(legs, 0, duration);
    const tick = (now: number) => {
      ms = Math.min(duration, ms + (last ? Math.min(now - last, MAX_STEP_MS) : 0));
      last = now;
      el.style.clipPath = clipAt(legs, ms, duration);
      if (ms < duration) raf = requestAnimationFrame(tick);
      else finish();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, frame]);

  const sheet: CSSProperties = phase === "closed" ? { visibility: "hidden" } : {};

  const at = (step: number) => WORDS_AT + step * WORDS_STAGGER;
  /** For the pieces that fade rather than reveal: the swatches, rules, clock and icons. */
  const fade = (step: number): CSSProperties => ({
    opacity: open ? 1 : 0,
    transition: "opacity 500ms cubic-bezier(0.16, 1, 0.3, 1)",
    transitionDelay: open ? `${at(step)}ms` : "0ms",
  });

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      className={`fixed inset-0 z-50 [container-type:inline-size] ${phase === "closed" ? "pointer-events-none" : ""}`}
    >
      <div
        ref={sheetRef}
        className="menu-sheet absolute inset-0 overflow-y-auto overscroll-contain bg-navy text-white"
        style={sheet}
      >
        {/* The sheet's own box — 16 in from the window's top and sides, 44
            short of its foot (198:19947). The clip on the layer above is what
            actually shapes it; this places the contents inside it. */}
        <div className="absolute top-4 right-4 bottom-[44px] left-4">
          {/* The destinations (198:19949) — 64px display face, 8×4 padding. */}
          <nav className="flex flex-col items-start p-4 lg:p-[1.111cqw]">
            {navLinks.map((link, i) => (
              <MenuLink
                key={link.label}
                label={link.label}
                href={link.href}
                ready={link.ready}
                active={link.ready && !link.href.includes("#") && pathname === link.href}
                play={open}
                delay={at(1 + i)}
                onClose={onClose}
              />
            ))}
          </nav>

          {/* Close (198:19960) — 24px, in the top-right corner. */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-0 right-0 p-4 font-sans text-[20px] leading-normal font-semibold uppercase transition-opacity hover:opacity-70 lg:p-[1.111cqw] lg:text-[1.667cqw]"
          >
            <BlockReveal text="Close" play={open} delay={at(0)} barClassName="bg-white" />
          </button>

          {/* The project list (198:20032…) — 573 wide at 801, rows 62 apart
              from 146 down. */}
          <ul className="absolute top-[10.139cqw] left-[55.625cqw] hidden w-[39.792cqw] flex-col gap-[1.25cqw] lg:flex">
            {MENU_PROJECTS.map((project, i) => (
              <li
                key={project.slug}
                className="relative flex items-center justify-between px-[1.111cqw] py-[0.833cqw] font-sans text-[1.111cqw] leading-normal"
              >
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-px bg-[rgba(150,150,150,0.3)]"
                  style={fade(6 + i)}
                />
                <span className="flex w-[13.889cqw] items-center gap-[0.833cqw]">
                  <span
                    aria-hidden
                    className="size-[0.556cqw] shrink-0 bg-sand"
                    style={fade(6 + i)}
                  />
                  <span className="font-semibold whitespace-nowrap uppercase">
                    <BlockReveal
                      text={project.listName}
                      play={open}
                      delay={at(6 + i)}
                      barClassName="bg-white"
                    />
                  </span>
                </span>
                <span className="w-[13.889cqw]">
                  <BlockReveal
                    text={project.platform}
                    play={open}
                    delay={at(6 + i)}
                    barClassName="bg-white"
                  />
                </span>
                <span className="w-[2.778cqw] uppercase">
                  <BlockReveal
                    text={project.year}
                    play={open}
                    delay={at(6 + i)}
                    barClassName="bg-white"
                  />
                </span>
              </li>
            ))}
          </ul>

          {/* The foot (198:19962) — clock, contact line, socials. */}
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-6 p-4 lg:p-[1.111cqw]">
            <div style={fade(11)}>
              <LocalTimeBadge onAccent />
            </div>

            <div className="flex flex-col items-center gap-2">
              <p className="font-mono text-[14.147px] leading-normal tracking-[0.2829px] whitespace-nowrap">
                <BlockReveal text="Let’s talk" play={open} delay={at(11)} barClassName="bg-white" />
              </p>
              <a
                href={`mailto:${site.email}`}
                className="font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap underline decoration-solid [text-underline-position:from-font] transition-opacity hover:opacity-70"
              >
                <BlockReveal text={site.email} play={open} delay={at(12)} barClassName="bg-white" />
              </a>
            </div>

            <div style={fade(13)}>
              <SocialIcons gap="gap-3" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * One destination. At rest it is white type straight on the navy; the current
 * page, and whichever one the cursor is on, sits in a white block with the
 * type in ink — "Work" in the file.
 */
function MenuLink({
  label,
  href,
  ready,
  active,
  play,
  delay,
  onClose,
}: {
  label: string;
  href: string;
  ready: boolean;
  active: boolean;
  play: boolean;
  delay: number;
  onClose: () => void;
}) {
  // The current page's block waits for its own words: shown from the start, it
  // would appear in the corner while the sheet is still unfolding around it.
  const lit = active && play;
  const box = [
    "group/link flex items-center px-2 py-1 font-display text-[40px] leading-[1.2] tracking-[-0.02em] whitespace-nowrap transition-colors duration-200 lg:px-[0.556cqw] lg:py-[0.278cqw] lg:text-[4.444cqw]",
    lit ? "bg-white text-strong" : "text-white",
    ready && !active ? "hover:bg-white hover:text-strong" : "",
  ].join(" ");
  const boxStyle = { transitionDelay: lit ? `${delay}ms` : "0ms" };
  const words = (
    <BlockReveal
      text={label}
      play={play}
      delay={delay}
      barClassName={active ? "bg-navy" : "bg-white"}
    />
  );

  if (!ready) {
    return (
      <span aria-disabled className={`${box} cursor-default`} style={boxStyle}>
        {words}
      </span>
    );
  }
  return (
    <Link href={href} onClick={onClose} className={box} style={boxStyle}>
      {words}
    </Link>
  );
}
