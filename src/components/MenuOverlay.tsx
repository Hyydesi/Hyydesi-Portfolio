"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { menuSocials, navLinks, site } from "@/data/site";
import { BlockReveal } from "./BlockReveal";
import { HackyText } from "./ScrambleText";
import { SocialIcons } from "./SocialIcons";
import { playUiSound } from "./UiSounds";

/**
 * Menu (Figma 277:29467) — a narrow navy panel down the right of the window,
 * hung from the nav's navy square and flush with its right edge: the
 * destinations at the top in the display face, a close cross in its corner,
 * and the contact line and the socials at its foot. The page stays in view
 * beside it; a click anywhere off the panel closes it.
 *
 * The panel grows out of the square that opens it. It first runs out sideways
 * into a strip the width of the panel, at the square's own height, and then
 * opens downward to its full size; closing folds it back the other way. That
 * is all one clip, set frame by frame from the square's box to the panel's —
 * see the layout effect in the component.
 *
 * Once the panel is open the words arrive with the same block reveal as the
 * /work headlines, one after another. Closing takes the words away at once and
 * lets the panel do the leaving.
 *
 * Like kprverse.com's menu, it sounds as it opens and closes, and a
 * destination scrambles and settles again under the pointer with a flicker of
 * its own (HackyText, menu_hover).
 *
 * On a phone none of that: the panel is a bottom sheet, the width of the
 * screen with its top corners rounded, that slides up over a dimmed page with
 * everything already on it, and slides back down to close.
 *
 * The panel is navy, except where navy would sit on navy or vanish into the
 * dark: opened over the navy footer it is black, and over the Universe's
 * dark field it is white with everything on it inked instead.
 */

type Tone = "navy" | "black" | "white";

const TONES: Record<
  Tone,
  { sheet: string; bar: string; rest: string; lit: string; litBar: string; hover: string; icon: string }
> = {
  navy: {
    sheet: "bg-navy text-white",
    bar: "bg-white",
    rest: "text-white",
    lit: "bg-white text-strong",
    litBar: "bg-navy",
    hover: "hover:bg-white hover:text-strong",
    icon: "",
  },
  black: {
    sheet: "bg-ink text-white",
    bar: "bg-white",
    rest: "text-white",
    lit: "bg-white text-strong",
    litBar: "bg-ink",
    hover: "hover:bg-white hover:text-strong",
    icon: "",
  },
  white: {
    sheet: "bg-white text-ink",
    bar: "bg-ink",
    // On white, the destinations wait in grey and ink in under the pointer.
    rest: "text-faint",
    lit: "bg-ink text-white",
    litBar: "bg-white",
    hover: "hover:bg-ink hover:text-white",
    // The cross is drawn in white.
    icon: "invert",
  },
};

/** Which panel suits what is behind the nav at the moment it opens. */
function toneFor(pathname: string): Tone {
  if (pathname === "/universe") return "white";
  // The footer turns the nav white once its navy has opened past it.
  if (document.documentElement.dataset.navTone === "light") return "black";
  return "navy";
}

const OPEN_MS = 1300;
const CLOSE_MS = 1000;

/** When the first words start, as the sheet finishes opening… */
const WORDS_AT = 1150;
/** …and how far behind the one before it each next piece starts. */
const WORDS_STAGGER = 70;

type Phase = "closed" | "opening" | "closing";

/** The bottom sheet's slide, up and down. */
const SHEET_IN = "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)";
const SHEET_OUT = "transform 300ms cubic-bezier(0.4, 0, 1, 1)";
/** As tall as the menu needs, leaving a strip of the page showing above it. */
const SHEET_HEIGHT = 560;
const SHEET_GAP = 48;

/** The bottom sheet's box on a phone: the full width, up from the foot. */
function sheetFrame(): Frame {
  const height = window.innerHeight;
  return {
    top: Math.max(SHEET_GAP, height - SHEET_HEIGHT),
    right: 0,
    bottom: 0,
    left: 0,
    radius: PANEL_RADIUS,
  };
}

/**
 * A box as insets from the window. A fixed box already stops at the window's
 * scrollbar, so the insets are taken against the width inside it, not the
 * window's.
 */
type Frame = { top: number; right: number; bottom: number; left: number; radius: number };
/** The square's corners, which the clip starts from, and the panel's. */
const SQUARE_RADIUS = 4;
const PANEL_RADIUS = 16;
const NO_FRAME: Frame = { top: 18, right: 18, bottom: 0, left: 0, radius: SQUARE_RADIUS };

/**
 * The panel: 428 wide, its right edge on the square's, starting 5 above the
 * square's top. On a window too narrow for that, it keeps a 16 margin on its
 * left instead.
 */
const PANEL_WIDTH = 428;
const PANEL_ABOVE_SQUARE = 5;
const PANEL_FOOT = 24;
/**
 * Figma's 713 tall, whatever the window's height; a window too short for it
 * keeps PANEL_FOOT clear below instead.
 */
const PANEL_HEIGHT = 713;
const PANEL_MARGIN = 16;

/**
 * Where the panel starts from — the mark that opened it: the nav's square, or
 * on a phone the two bars in the pill at the foot — and where it ends.
 */
function measureFrames(): { square: Frame; panel: Frame } {
  const width = document.documentElement.clientWidth;
  const height = window.innerHeight;
  const el = [...document.querySelectorAll<HTMLElement>("[data-menu-origin]")].find(
    (mark) => mark.offsetWidth > 0,
  );
  // The square shrinks under the pointer, and it is under the pointer when
  // it is clicked, so its drawn box is a little small. It shrinks about its
  // middle, though, so the middle and its unscaled size give the real box —
  // measured smaller, the panel stopped short and let the square show past
  // its edge once the square had grown back.
  const drawn = el?.getBoundingClientRect();
  const size = el?.offsetWidth ?? 20;
  const box = drawn
    ? new DOMRect(
        drawn.left + drawn.width / 2 - size / 2,
        drawn.top + drawn.height / 2 - size / 2,
        size,
        size,
      )
    : new DOMRect(width - 38, 18, 20, 20);
  const square = {
    top: box.top,
    right: width - box.right,
    bottom: height - box.bottom,
    left: box.left,
    radius: SQUARE_RADIUS,
  };
  // Opened from the pill at the foot of a phone's screen, the panel can't hang
  // from its mark: it takes the screen inside the margins, and the strip it
  // runs out into first sits down at the mark, so the sheet opens upward.
  const fromFoot = box.top > height / 2;
  const top = fromFoot ? PANEL_MARGIN : Math.max(0, square.top - PANEL_ABOVE_SQUARE);
  const right = fromFoot ? PANEL_MARGIN : square.right;
  const panelWidth = Math.min(PANEL_WIDTH, width - right - PANEL_MARGIN);
  return {
    square,
    panel: {
      top,
      right,
      bottom: Math.max(PANEL_FOOT, height - top - PANEL_HEIGHT),
      left: width - right - panelWidth,
      radius: PANEL_RADIUS,
    },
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
  return `inset(${edge("top")} ${edge("right")} ${edge("bottom")} ${edge("left")} round ${edge("radius")})`;
}

export function MenuOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("closed");
  const [{ square: frame, panel }, setFrames] = useState({ square: NO_FRAME, panel: NO_FRAME });
  const [tone, setTone] = useState<Tone>("navy");
  const t = TONES[tone];
  const wasOpen = useRef(false);
  // Settled as it opens, and kept through the close, so a sheet goes back the
  // way it came even if the window changes size meanwhile.
  const [sheetMode, setSheetMode] = useState(false);

  useEffect(() => {
    if (open) {
      const phone = window.matchMedia("(max-width: 767px)").matches;
      setSheetMode(phone);
      setFrames(phone ? { square: NO_FRAME, panel: sheetFrame() } : measureFrames());
      setTone(toneFor(pathname));
      setPhase("opening");
      playUiSound("menu_open");
    } else {
      setPhase((current) => (current === "closed" ? current : "closing"));
      // However it closed — the cross, Escape, a click off it, a destination.
      if (wasOpen.current) playUiSound("menu_close");
    }
    wasOpen.current = open;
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

    if (sheetMode) {
      el.style.clipPath = `inset(${panel.top}px 0 0 0 round ${PANEL_RADIUS}px ${PANEL_RADIUS}px 0 0)`;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (phase === "opening") {
        // From below the screen, laid on before this render is painted.
        el.style.transition = "none";
        el.style.transform = "translateY(100%)";
        el.getBoundingClientRect();
        el.style.transition = reduced ? "none" : SHEET_IN;
        el.style.transform = "translateY(0)";
        return;
      }
      el.style.transition = reduced ? "none" : SHEET_OUT;
      el.style.transform = "translateY(100%)";
      if (reduced) {
        setPhase("closed");
        return;
      }
      const done = () => setPhase("closed");
      el.addEventListener("transitionend", done, { once: true });
      return () => el.removeEventListener("transitionend", done);
    }
    el.style.transition = "";
    el.style.transform = "";

    const strip: Frame = {
      top: frame.top,
      right: panel.right,
      bottom: frame.bottom,
      left: panel.left,
      // Still the square's corners while it runs out sideways; they round
      // out to the panel's as it opens down.
      radius: SQUARE_RADIUS,
    };
    const legs = phase === "opening" ? ([frame, strip, panel] as const) : ([panel, strip, frame] as const);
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
  }, [phase, frame, panel, sheetMode]);

  const sheet: CSSProperties = phase === "closed" ? { visibility: "hidden" } : {};

  const at = (step: number) => WORDS_AT + step * WORDS_STAGGER;
  /** For the pieces that fade rather than reveal: the cross and the icons. */
  const fade = (step: number): CSSProperties =>
    sheetMode
      ? {}
      : {
          opacity: open ? 1 : 0,
          transition: "opacity 500ms cubic-bezier(0.16, 1, 0.3, 1)",
          transitionDelay: open ? `${at(step)}ms` : "0ms",
        };
  /** The words' entrance — none in a sheet, which arrives with them on it. */
  const reveal = sheetMode ? null : open;

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      // The layer spans the window, but the clip shapes what of the panel can
      // be hit as well as what is seen, so a click that lands on this layer
      // itself landed off the panel.
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 z-50 ${phase === "closed" ? "pointer-events-none" : ""}`}
    >
      {/* Under a sheet, the page dims. */}
      {sheetMode ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-black/40"
          style={{ opacity: open ? 1 : 0, transition: "opacity 300ms ease" }}
        />
      ) : null}
      <div
        ref={sheetRef}
        className={`menu-sheet absolute inset-0 overflow-y-auto overscroll-contain ${t.sheet}`}
        style={sheet}
      >
        {/* The panel's own box. The clip on the layer above is what actually
            shapes it; this places the contents inside it. */}
        <div
          className="absolute flex flex-col justify-between"
          style={{ top: panel.top, right: panel.right, bottom: panel.bottom, left: panel.left }}
        >
          {/* The destinations (277:29468) — 48px display face, 8×4 padding. */}
          <nav className="flex flex-col items-start p-4">
            {navLinks.map((link, i) => (
              <MenuLink
                key={link.label}
                label={link.label}
                href={link.href}
                ready={link.ready}
                active={link.ready && !link.href.includes("#") && pathname === link.href}
                play={reveal}
                delay={sheetMode ? 0 : at(1 + i)}
                tone={t}
                onClose={onClose}
              />
            ))}
          </nav>

          {/* The foot (277:29481) — the contact line over the socials. */}
          <div className="flex flex-col items-start gap-8 p-4">
            <div className="flex flex-col items-start gap-2">
              <p className="font-mono text-[14.147px] leading-normal tracking-[0.2829px] whitespace-nowrap">
                <BlockReveal text="Let’s talk" play={reveal} delay={at(6)} barClassName={t.bar} />
              </p>
              <a
                href={`mailto:${site.email}`}
                className="font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap underline decoration-solid [text-underline-position:from-font] transition-opacity hover:opacity-70"
              >
                <BlockReveal text={site.email} play={reveal} delay={at(7)} barClassName={t.bar} />
              </a>
            </div>

            <div style={fade(8)}>
              <SocialIcons items={menuSocials} gap="gap-3" />
            </div>
          </div>

          {/* Close (277:29562) — a 32px cross in the panel's corner. */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            data-sound-quiet
            className="absolute top-4 right-4 size-8 transition-opacity hover:opacity-70"
          >
            <span className="block" style={fade(0)}>
              <Image src="/assets/icon-close.svg" alt="" width={32} height={32} className={t.icon} />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * One destination. At rest it is type straight on the panel; the current page,
 * and whichever one the cursor is on, sits in a block of the type's colour
 * with the type in the panel's — "Work" in the file.
 */
function MenuLink({
  label,
  href,
  ready,
  active,
  play,
  delay,
  tone,
  onClose,
}: {
  label: string;
  href: string;
  ready: boolean;
  active: boolean;
  /** As BlockReveal takes it: `null` for no entrance, the words just there. */
  play: boolean | null;
  delay: number;
  tone: (typeof TONES)[Tone];
  onClose: () => void;
}) {
  // The current page's block waits for its own words: shown from the start, it
  // would appear in the corner while the sheet is still unfolding around it.
  const lit = active && play !== false;
  const box = [
    "group/link flex items-center px-2 py-1 font-display text-[40px] leading-[1.25] tracking-[-0.02em] whitespace-nowrap transition-colors duration-200 sm:text-[48px]",
    lit ? tone.lit : tone.rest,
    ready && !active ? tone.hover : "",
  ].join(" ");
  const boxStyle = { transitionDelay: lit ? `${delay}ms` : "0ms" };
  // Bumped on each hover of the whole row, which plays the scramble.
  const [run, setRun] = useState(0);
  const words = (
    <BlockReveal
      text={label}
      play={play}
      delay={delay}
      barClassName={active ? tone.litBar : tone.bar}
      after={<HackyText text={label} run={run} />}
    />
  );

  if (!ready) {
    return (
      <span aria-disabled className={`${box} cursor-default`} style={boxStyle}>
        {words}
        {/* A page still to come says so, small and in the mono, a word to a
            line (the box is only as wide as its longest word), hung off the
            word's top edge and coming in a beat after it. */}
        <span className="ml-3 w-min self-start pt-[0.6em] font-mono whitespace-normal text-[12px] leading-[1.2] uppercase">
          <BlockReveal text="Coming soon" play={play} delay={delay + 120} barClassName={tone.bar} />
        </span>
      </span>
    );
  }
  return (
    <Link
      href={href}
      onClick={onClose}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") setRun((n) => n + 1);
      }}
      data-sound-hover="menu_hover"
      data-sound-quiet
      className={box}
      style={boxStyle}
    >
      {words}
    </Link>
  );
}
