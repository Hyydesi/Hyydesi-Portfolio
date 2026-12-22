"use client";

import Image from "next/image";
import { PHONE } from "@/components/stage";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { menuGreeting, menuLinks, menuSocials, site } from "@/data/site";
import { BlockReveal } from "./BlockReveal";
import { GhostType } from "./GhostType";
import { HackyText } from "./ScrambleText";
import { SocialIcons } from "./SocialIcons";
import { playUiSound } from "./UiSounds";

/**
 * Menu (Figma 538:28065) — a dark card down the top right of the window, 304
 * wide, flush with the nav's 16px edges: the portrait and a greeting at its
 * head, the destinations in the display face, a pair of buttons to get in
 * touch, the socials, and a close bar at its foot. The page stays in view
 * beside it; a click anywhere off it closes it.
 *
 * It grows out of whatever opened it. From the scrolled nav's pill (Nav) —
 * the same dark, the same height — the pill simply stretches down into the
 * card, and the portrait at the pill's end travels left across it, growing
 * from the little round avatar into the card's square one. From the navy
 * square of the nav at the top of the page it opens out the same way, the
 * portrait growing out of the square. Either way it is one clip, set frame by
 * frame from the mark's box to the card's — see the layout effect below — and
 * the portrait is moved on the same clock, so it stays inside the clip.
 *
 * Once the card is open the words arrive with the same block reveal as the
 * /work headlines, one after another, and a beat behind them the greeting —
 * "Xin chào" and the line under it — types itself on, typewriter fashion.
 * Closing takes the words away at once and lets the card,
 * and the portrait, do the leaving.
 *
 * Like kprverse.com's menu, it sounds as it opens and closes, and a
 * destination scrambles and settles again under the pointer with a flicker of
 * its own (HackyText, menu_hover).
 *
 * Over the Universe's dark field the card is white, with everything on it
 * inked instead, and it turns from the dark of the pill as it grows.
 *
 * On a phone none of that: the card is a bottom sheet, the width of the
 * screen with its top corners rounded, that slides up over a dimmed page with
 * everything already on it, and slides back down to close.
 */

/** How the card moves, by what it grows out of. */
const FROM_PILL = { open: 750, close: 600, wordsAt: 600 };
const FROM_MARK = { open: 850, close: 650, wordsAt: 700 };
/**
 * The greeting writes itself a beat after the words start: "Xin chào" typed a
 * letter at a time behind a blinking caret, then, after a breath, the line
 * under it the way the Home bio writes itself (GhostType) — "I’m Hyy," typed,
 * the rest offered as ghost text and taken with a Tab.
 */
const HELLO_AFTER = 800;
const HELLO_STEP = 90;
const GREETING_PAUSE = 250;
/** Where the greeting's typed part ends and the offered part begins. */
const GREETING_TYPED = `${menuGreeting.lead}${menuGreeting.name},`;
const GREETING_OFFERED = menuGreeting.rest.slice(1);
/** How far behind the one before it each next piece starts. */
const WORDS_STAGGER = 70;

type Phase = "closed" | "opening" | "closing";

/** The bottom sheet's slide, up and down. */
const SHEET_IN = "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)";
const SHEET_OUT = "transform 300ms cubic-bezier(0.4, 0, 1, 1)";
/** The strip of the page left showing above a sheet, at least. */
const SHEET_GAP = 48;

/**
 * A box as insets from the window. A fixed box already stops at the window's
 * scrollbar, so the insets are taken against the width inside it, not the
 * window's.
 */
type Frame = { top: number; right: number; bottom: number; left: number; radius: number };
const PANEL_RADIUS = 20;
const NO_FRAME: Frame = { top: 16, right: 16, bottom: 0, left: 0, radius: 4 };

/**
 * The card: 304 wide, its top and right on the nav's 16px edges, as tall as
 * what is on it. On a window too narrow for that it keeps a 16 margin on its
 * left instead, and on one too short, 16 clear below.
 */
export const PANEL_WIDTH = 304;
const PANEL_EDGE = 16;

/** The portrait at the card's head: 60 square, 6 corners. */
const AVATAR_RADIUS = 6;

/**
 * The card's ground: the dark of the file, or white over the Universe's own
 * dark field, where the dark card would sink into it. Everything on the card
 * turns with it.
 */
type RGB = readonly [number, number, number];
const GROUND: Record<"dark" | "light", RGB> = { dark: [53, 53, 53], light: [255, 255, 255] };

/** An element's background colour, if it has a solid one. */
function groundOf(el?: Element | null): RGB | null {
  if (!el) return null;
  const parts = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number);
  if (!parts || parts.length < 3 || (parts.length > 3 && parts[3] === 0)) return null;
  return [parts[0], parts[1], parts[2]];
}

/** What sits on each ground. */
const INK = {
  dark: {
    text: "text-white",
    bar: "bg-white",
    accent: "text-[#d3b394]",
    rest: "text-white",
    lit: "bg-white text-[#1c1c1c]",
    hover: "hover:bg-white hover:text-[#1c1c1c]",
    litBar: "bg-[#353535]",
    plain: "bg-white text-[#1c1c1c]",
    // What each button fills with under the pointer (globals.css .btn-wipe),
    // and the colour its label turns.
    plainWipe: "[--wipe:var(--color-sand)] [--wipe-ink:#1c1c1c]",
    bookWipe: "[--wipe:white] [--wipe-ink:#1c1c1c]",
    close: "border-white/24 [--wipe:white] [--wipe-ink:#1c1c1c]",
    // The icons are drawn white on a faint white tile.
    icons: "",
  },
  light: {
    text: "text-[#1c1c1c]",
    bar: "bg-[#1c1c1c]",
    accent: "text-[#a8835e]",
    rest: "text-[#1c1c1c]",
    lit: "bg-[#1c1c1c] text-white",
    hover: "hover:bg-[#1c1c1c] hover:text-white",
    litBar: "bg-white",
    plain: "bg-[#1c1c1c] text-white",
    plainWipe: "[--wipe:var(--color-sand)] [--wipe-ink:#1c1c1c]",
    bookWipe: "[--wipe:#1c1c1c] [--wipe-ink:white]",
    close: "border-black/16 [--wipe:#1c1c1c] [--wipe-ink:white]",
    // Turned over to ink on a faint ink tile.
    icons: "invert",
  },
};
type Ink = (typeof INK)["dark"];

const mix = (from: RGB, to: RGB, k: number) =>
  `rgb(${from.map((c, i) => Math.round(c + (to[i] - c) * k)).join(" ")})`;

/** The mark that opens the menu, as the nav has it now. */
function originMark() {
  return [...document.querySelectorAll<HTMLElement>("[data-menu-origin]")].find(
    (mark) => mark.offsetWidth > 0,
  );
}

/**
 * An element's box as laid out. The nav's marks shrink under the pointer, and
 * they are under the pointer when clicked, so the drawn box is a little small;
 * they shrink about their middle, though, so the middle and the unscaled size
 * give the real box — measured smaller, the card stopped short and let the
 * mark show past its edge once it had grown back.
 */
function layoutBox(el: HTMLElement) {
  const drawn = el.getBoundingClientRect();
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  return new DOMRect(drawn.left + drawn.width / 2 - w / 2, drawn.top + drawn.height / 2 - h / 2, w, h);
}

/** Where the card starts from — the mark that opened it — and where it ends. */
function measureFrames(contentHeight: number): { origin: Frame; panel: Frame; wide: boolean } {
  const width = document.documentElement.clientWidth;
  const height = window.innerHeight;
  const el = originMark();
  const box = el ? layoutBox(el) : new DOMRect(width - 36, 18, 20, 20);
  const corner = el ? parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 : 4;
  const origin = {
    top: box.top,
    right: width - box.right,
    bottom: height - box.bottom,
    left: box.left,
    radius: Math.min(corner, box.width / 2, box.height / 2),
  };
  const panelWidth = Math.min(PANEL_WIDTH, width - PANEL_EDGE * 2);
  // A mark as wide as the card is already a strip; it only has to grow down.
  const wide = box.width >= panelWidth * 0.6;
  // Grown out of the pill it keeps the pill's right edge, which /info draws
  // in from its strip; out of the nav's square, the nav's 16.
  const right = wide ? origin.right : PANEL_EDGE;
  return {
    origin,
    panel: {
      top: PANEL_EDGE,
      right,
      bottom: Math.max(PANEL_EDGE, height - PANEL_EDGE - contentHeight),
      left: width - right - panelWidth,
      radius: PANEL_RADIUS,
    },
    wide,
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

/** The clip `ms` into a run through the boxes, an equal share of the time to each leg. */
function clipAt(legs: readonly Frame[], ms: number, duration: number) {
  const share = duration / (legs.length - 1);
  const leg = Math.min(legs.length - 2, Math.floor(ms / share));
  const k = EASE(Math.min(1, (ms - leg * share) / share));
  const from = legs[leg];
  const to = legs[leg + 1];
  const edge = (side: keyof Frame) => `${from[side] + (to[side] - from[side]) * k}px`;
  return `inset(${edge("top")} ${edge("right")} ${edge("bottom")} ${edge("left")} round ${edge("radius")})`;
}

/** Where the portrait starts from, and how round it is there. */
type Spot = { left: number; top: number; size: number; radius: number };

/**
 * The portrait `k` of the way from `from` to its place in the card, as a
 * transform on it where it sits, and its corners before that scale.
 */
function avatarAt(from: Spot, to: Spot, k: number) {
  const s0 = from.size / to.size;
  const scale = s0 + (1 - s0) * k;
  const x = (from.left - to.left) * (1 - k);
  const y = (from.top - to.top) * (1 - k);
  const r0 = from.radius / s0;
  return {
    transform: `translate(${x}px, ${y}px) scale(${scale})`,
    radius: `${r0 + (to.radius - r0) * k}px`,
  };
}

export function MenuOverlay({
  open,
  onClose,
  onShownChange,
}: {
  open: boolean;
  onClose: () => void;
  /** Told whether the card is on screen at all, opening or closing included. */
  onShownChange?: (shown: boolean) => void;
}) {
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("closed");
  const [{ origin, panel, wide }, setFrames] = useState({ origin: NO_FRAME, panel: NO_FRAME, wide: false });
  const [avatarFrom, setAvatarFrom] = useState<Spot | null>(null);
  // White over the Universe; and the colour of the mark it opened from, which
  // the card turns from as it grows so it never jumps from one to the other.
  const [light, setLight] = useState(false);
  const [markGround, setMarkGround] = useState<RGB | null>(null);
  const wasOpen = useRef(false);
  // Settled as it opens, and kept through the close, so a sheet goes back the
  // way it came even if the window changes size meanwhile.
  const [sheetMode, setSheetMode] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLDivElement>(null);
  const motion = wide ? FROM_PILL : FROM_MARK;

  useEffect(() => {
    if (open) {
      const phone = window.matchMedia(PHONE).matches;
      const contentHeight = contentRef.current?.offsetHeight ?? 560;
      setSheetMode(phone);
      setLight(pathname === "/universe");
      setMarkGround(phone ? null : groundOf(originMark()));
      if (phone) {
        const height = window.innerHeight;
        setFrames({
          origin: NO_FRAME,
          panel: {
            top: Math.max(SHEET_GAP, height - contentHeight),
            right: 0,
            bottom: 0,
            left: 0,
            radius: PANEL_RADIUS,
          },
          wide: false,
        });
        setAvatarFrom(null);
      } else {
        const frames = measureFrames(contentHeight);
        setFrames(frames);
        // The portrait comes from the avatar at the pill's end, or, opened
        // from the square, out of the square itself.
        const avatar = [...document.querySelectorAll<HTMLElement>("[data-menu-avatar]")].find(
          (el) => el.offsetWidth > 0,
        );
        const from = avatar ? layoutBox(avatar) : null;
        const mark = originMark();
        const square = mark ? layoutBox(mark) : null;
        setAvatarFrom(
          from
            ? { left: from.left, top: from.top, size: from.width, radius: from.width / 2 }
            : square
              ? { left: square.left, top: square.top, size: square.width, radius: frames.origin.radius }
              : null,
        );
      }
      setPhase("opening");
      playUiSound("menu_open");
    } else {
      setPhase((current) => (current === "closed" ? current : "closing"));
      // However it closed — the button, Escape, a click off it, a destination.
      if (wasOpen.current) playUiSound("menu_close");
    }
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    onShownChange?.(phase !== "closed");
  }, [phase, onShownChange]);

  // The page stays put while the menu is up. It is held by refusing the ways it
  // would scroll rather than with `overflow: hidden`, which takes the scrollbar
  // away and shifts the whole page — the nav with it — sideways into the space
  // it leaves.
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

  // The clip, written straight onto the sheet every frame, and the portrait
  // moved with it. The first frame is laid on here, before the browser paints
  // the render that shows the sheet, so the first thing anyone sees is the mark
  // itself.
  useLayoutEffect(() => {
    const el = sheetRef.current;
    const avatar = avatarRef.current;
    const slot = slotRef.current;
    if (!el || !avatar || !slot || phase === "closed") return;
    const ground = light ? GROUND.light : GROUND.dark;

    if (sheetMode) {
      el.style.backgroundColor = `rgb(${ground.join(" ")})`;
      // Measured before it was laid out as a sheet, the card came out short
      // and its foot was cut off by the screen's. Measured again now, once,
      // before anything is painted.
      const content = contentRef.current;
      if (phase === "opening" && content) {
        // Against what is visible: with the browser's bars showing, a phone's
        // layout viewport runs on below them.
        const visible = window.visualViewport?.height ?? window.innerHeight;
        const top = Math.max(SHEET_GAP, visible - content.offsetHeight);
        if (Math.abs(top - panel.top) > 0.5) {
          setFrames((frames) => ({ ...frames, panel: { ...frames.panel, top } }));
          return;
        }
      }
      avatar.style.transform = "";
      avatar.style.borderRadius = "";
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

    // Straight from the mark to the card, whichever it is. From the square it
    // used to run sideways into a strip first, but the portrait, growing on
    // the same clock, was cut down to a sliver inside it.
    const way = [origin, panel];
    const legs = phase === "opening" ? way : [...way].reverse();
    const duration = phase === "opening" ? motion.open : motion.close;

    // The portrait's place in the card, as the card is laid out now.
    const placed = slot.getBoundingClientRect();
    const to: Spot = { left: placed.left, top: placed.top, size: placed.width, radius: AVATAR_RADIUS };
    const from = avatarFrom ?? to;
    const start = markGround ?? ground;
    const moveAvatar = (ms: number) => {
      const k = EASE(Math.min(1, ms / duration));
      const open = phase === "opening" ? k : 1 - k;
      const { transform, radius } = avatarAt(from, to, open);
      avatar.style.transform = transform;
      avatar.style.borderRadius = radius;
      // The mark's colour turns to the card's over the first part of the
      // growth, and back over the last of the fold.
      el.style.backgroundColor = mix(start, ground, Math.min(1, open / 0.6));
    };

    // Closing is over when the fold is, not after a fixed time. The clock
    // above can run slow, and a timer keeping real time would hide the sheet
    // before it had folded back into the mark.
    const finish = () => {
      if (phase === "closing") setPhase("closed");
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.clipPath = clipAt(legs, duration, duration);
      moveAvatar(duration);
      finish();
      return;
    }

    let ms = 0;
    let last = 0;
    let raf = 0;
    el.style.clipPath = clipAt(legs, 0, duration);
    moveAvatar(0);
    const tick = (now: number) => {
      ms = Math.min(duration, ms + (last ? Math.min(now - last, MAX_STEP_MS) : 0));
      last = now;
      el.style.clipPath = clipAt(legs, ms, duration);
      moveAvatar(ms);
      if (ms < duration) raf = requestAnimationFrame(tick);
      else finish();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, origin, panel, wide, sheetMode, avatarFrom, motion, light, markGround]);

  const sheet: CSSProperties = phase === "closed" ? { visibility: "hidden" } : {};

  const at = (step: number) => motion.wordsAt + step * WORDS_STAGGER;
  /** For the pieces that fade rather than reveal: the buttons and the icons. */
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
  const ink = light ? INK.light : INK.dark;
  const helloAt = at(0) + HELLO_AFTER;

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      // The layer spans the window, but the clip shapes what of the card can
      // be hit as well as what is seen, so a click that lands on this layer
      // itself landed off the card.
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
      {/* The card's shadow, laid on outside the clip so it follows it. */}
      <div
        className="pointer-events-none absolute inset-0"
        style={sheetMode ? undefined : { filter: "drop-shadow(0 3px 13.15px rgb(0 0 0 / 0.4))" }}
      >
        <div
          ref={sheetRef}
          className={`menu-sheet pointer-events-auto absolute inset-0 overflow-y-auto overscroll-contain ${ink.text}`}
          style={sheet}
        >
          {/* The card's own box, as tall as what is on it. The clip on the
              layer above is what actually shapes it; this places the contents
              inside it. */}
          <div
            ref={contentRef}
            className="absolute flex flex-col"
            style={{ top: panel.top, right: panel.right, left: panel.left }}
          >
            <div className="flex flex-col gap-10 p-4">
              {/* The greeting (538:28102): the portrait and two lines. */}
              <div className="flex items-center gap-4">
                <div ref={slotRef} className="relative size-[60px] shrink-0">
                  <div
                    ref={avatarRef}
                    className="absolute inset-0 origin-top-left overflow-hidden"
                    style={{ borderRadius: AVATAR_RADIUS }}
                  >
                    <Image
                      src="/assets/menu-avatar.webp"
                      alt=""
                      fill
                      sizes="60px"
                      className="object-cover"
                    />
                  </div>
                </div>
                {/* The greeting's caret and sweep are in the accent: navy on
                    white, the greeting's sand on the dark. */}
                <div
                  className="flex min-w-0 flex-1 flex-col gap-1"
                  style={light ? undefined : ({ "--color-navy": "#d3b394" } as CSSProperties)}
                >
                  {/* Typed on rather than revealed, after the rest. */}
                  <p className="font-mono text-[12px] leading-normal tracking-[0.24px]">
                    <Typewriter
                      parts={[{ text: menuGreeting.hello }]}
                      play={reveal}
                      delay={helloAt}
                      step={HELLO_STEP}
                      // Waiting in the corner once the card has grown, not
                      // while it is still opening around it — a little after,
                      // as the card's clock can run behind a busy frame.
                      caretAt={motion.open + 150}
                    />
                  </p>
                  <p className="font-sans text-[14px] leading-normal font-semibold tracking-[0.28px] text-balance">
                    {reveal === null ? (
                      <>
                        {menuGreeting.lead}
                        <span className={ink.accent}>{menuGreeting.name}</span>
                        {menuGreeting.rest}
                      </>
                    ) : (
                      <GhostType
                        text={GREETING_TYPED}
                        completion={GREETING_OFFERED}
                        startAt={
                          reveal ? helloAt + [...menuGreeting.hello].length * HELLO_STEP + GREETING_PAUSE : null
                        }
                        highlight={{
                          start: menuGreeting.lead.length,
                          end: menuGreeting.lead.length + menuGreeting.name.length,
                          className: ink.accent,
                        }}
                      />
                    )}
                  </p>
                </div>
              </div>

              {/* The destinations (538:28097) — 32px display face. */}
              <nav className="flex flex-col items-start">
                {menuLinks.map((link, i) => (
                  <MenuLink
                    key={link.label}
                    label={link.label}
                    href={link.href}
                    ready={link.ready}
                    active={link.ready && pathname === link.href}
                    play={reveal}
                    delay={sheetMode ? 0 : at(2 + i)}
                    ink={ink}
                    onClose={onClose}
                  />
                ))}
              </nav>

              {/* Get in touch (538:28122): book a call, or write. */}
              <div className="flex gap-1" style={fade(2 + menuLinks.length)}>
                <a
                  href={site.booking}
                  target="_blank"
                  rel="noreferrer noopener"
                  className={`flex h-[41px] flex-1 items-center justify-center rounded-[75px] border-t-2 border-[#ffebd8] bg-gradient-to-b from-[#f5d6b9] to-[#d3b394] to-[72.392%] px-4 font-sans text-[14px] leading-normal font-semibold whitespace-nowrap text-[#1c1c1c] shadow-[inset_0_4px_11.4px_rgb(255_255_255/0.25),0_4px_5.7px_rgb(0_0_0/0.12)] btn-wipe [--wipe-edge:2px] ${ink.bookWipe}`}
                >
                  Book a call
                </a>
                <a
                  href={`mailto:${site.email}`}
                  className={`flex h-[41px] items-center justify-center rounded-[61px] px-4 font-sans text-[14px] leading-normal font-semibold tracking-[0.28px] whitespace-nowrap btn-wipe ${ink.plain} ${ink.plainWipe}`}
                >
                  Send email
                </a>
              </div>
            </div>

            {/* The foot (538:27999): the socials over the close bar. */}
            <div className="flex flex-col gap-8 p-4">
              <div className={ink.icons} style={fade(3 + menuLinks.length)}>
                <SocialIcons
                  items={menuSocials}
                  gap="gap-[9.951px]"
                  size={46.439}
                  cardClassName="rounded-[13.268px] bg-white/12"
                />
              </div>
              <button
                type="button"
                onClick={onClose}
                data-sound-quiet
                className={`flex h-[43px] w-full items-center justify-center rounded-[61px] border font-sans text-[14px] leading-normal font-semibold tracking-[0.28px] btn-wipe [--wipe-edge:1px] ${ink.close}`}
                style={fade(4 + menuLinks.length)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Text typed on like a typewriter: a letter at a time, `step` ms apart, after
 * `delay`, with a blinking caret after the last letter typed until it is all
 * there — and, from `caretAt` if it is given, blinking in place while it
 * waits to start. `parts` lets a run of it be set apart (the name, in its
 * colour).
 *
 * As BlockReveal takes `play`: `null` for just the text, `false` blank and
 * waiting, `true` to type. Every letter is laid out from the start and the
 * untyped ones just aren't shown yet, so the text holds its place and wraps
 * where it will end up: a word half typed never sits on the line above and
 * then jumps down as it fills.
 */
function Typewriter({
  parts,
  play,
  delay,
  step,
  caretAt,
}: {
  parts: { text: string; className?: string }[];
  play: boolean | null;
  delay: number;
  step: number;
  /** When the caret shows up to wait for the typing, in ms; else only once it types. */
  caretAt?: number;
}) {
  const total = parts.reduce((n, part) => n + [...part.text].length, 0);
  const [typed, setTyped] = useState(0);
  const [caretUp, setCaretUp] = useState(false);

  useEffect(() => {
    setTyped(0);
    setCaretUp(false);
    if (!play) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(total);
      return;
    }
    const waiting = caretAt === undefined ? 0 : window.setTimeout(() => setCaretUp(true), caretAt);
    let count = 0;
    let timer = window.setTimeout(function next() {
      setCaretUp(true);
      count += 1;
      setTyped(count);
      if (count < total) timer = window.setTimeout(next, step);
    }, delay);
    return () => {
      window.clearTimeout(waiting);
      window.clearTimeout(timer);
    };
  }, [play, total, delay, step, caretAt]);

  if (play === null) {
    return (
      <>
        {parts.map((part, i) => (
          <span key={i} className={part.className}>
            {part.text}
          </span>
        ))}
      </>
    );
  }

  const caretOn = play && typed < total && caretUp;
  // GhostType's caret, laid over the text so it takes no room.
  // A zero-width space gives it the line's height before anything is typed.
  const caret = (
    <span aria-hidden className="relative">
      {"\u200b"}
      <span className="ghost-caret ghost-caret-blink" style={{ right: "auto", left: 0 }} />
    </span>
  );
  let index = 0;
  return (
    <>
      <span className="sr-only">{parts.map((part) => part.text).join("")}</span>
      <span aria-hidden>
        {caretOn && typed === 0 ? caret : null}
        {parts.map((part, p) => (
          <span key={p} className={part.className}>
            {[...part.text].map((ch, c) => {
              index += 1;
              const shown = index <= typed;
              return (
                <span key={c} className="relative">
                  <span className={shown ? undefined : "invisible"}>{ch}</span>
                  {caretOn && index === typed ? <span className="ghost-caret ghost-caret-blink" /> : null}
                </span>
              );
            })}
          </span>
        ))}
      </span>
    </>
  );
}

/**
 * One destination. At rest it is type straight on the card; the current page,
 * and whichever one the cursor is on, sits in a block of the type's colour
 * with the type in the card's — "Work" in the file.
 */
function MenuLink({
  label,
  href,
  ready,
  active,
  play,
  delay,
  ink,
  onClose,
}: {
  label: string;
  href: string;
  ready: boolean;
  active: boolean;
  /** As BlockReveal takes it: `null` for no entrance, the words just there. */
  play: boolean | null;
  delay: number;
  ink: Ink;
  onClose: () => void;
}) {
  // The current page's block waits for its own words: shown from the start, it
  // would appear in the corner while the card is still unfolding around it.
  const lit = active && play !== false;
  const box = [
    "group/link flex items-center px-2 py-1 font-display text-[32px] leading-[40px] tracking-[-0.02em] whitespace-nowrap transition-colors duration-200",
    lit ? ink.lit : ink.rest,
    ready && !active ? ink.hover : "",
  ].join(" ");
  const boxStyle = { transitionDelay: lit ? `${delay}ms` : "0ms" };
  // Bumped on each hover of the whole row, which plays the scramble.
  const [run, setRun] = useState(0);
  const words = (
    <BlockReveal
      text={label}
      play={play}
      delay={delay}
      barClassName={active ? ink.litBar : ink.bar}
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
        <span className="ml-3 w-min self-start pt-[0.6em] font-mono whitespace-normal text-[11px] leading-[1.2] uppercase">
          <BlockReveal text="Coming soon" play={play} delay={delay + 120} barClassName={ink.bar} />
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
