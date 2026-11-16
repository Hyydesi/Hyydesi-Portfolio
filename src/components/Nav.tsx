"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { compactNavLinks, navRole, site } from "@/data/site";
import { AudioLines } from "./AudioLines";
import { LocalTimeBadge } from "./LocalTimeBadge";
import { PANEL_WIDTH } from "./MenuOverlay";
import { HackyLink } from "./ScrambleText";
import { isSilent, onMuted } from "./soundStore";

/**
 * The navigation (Figma 150:10275). Pinned and transparent: the vertical
 * wordmark in graphite, the clock, the role line and the sound toggle, and at
 * the right the links beside the navy square that opens the menu.
 *
 * Once the page has moved it goes compact (Figma 538:27920, from `md` up): the
 * wordmark turns a quarter to lie flat, its two words one over the other, and
 * the rest gives way to a sound toggle in a frosted circle and a dark pill
 * holding the links, a "Get in touch" button and the portrait — which opens
 * the menu, the card growing out of the pill (MenuOverlay). While the menu is
 * up the nav stays compact, wherever it was opened from, and the circle moves
 * along to sit beside the card. Back at the top it all comes back.
 *
 * Figma only draws the 1440 frame. Narrower than `sm` there isn't room for the
 * clock and the role line, so those drop out — the overlay carries them.
 *
 * On a phone the wordmark lies down once the page has moved: each word turns
 * upright and the two run on one line, a compact mark for the reading that
 * follows (MarkWord). Back at the top it stands up again.
 *
 * With `tuckOnScroll`, everything but the wordmark fades out once the page has
 * moved and comes back at the top, and it never goes compact. The work pages
 * use it: the service row takes the nav's place at the top of the window as
 * the page scrolls. The header is full width and stays in front, so while
 * tucked it lets clicks through to the row underneath; only the wordmark still
 * takes them.
 */

/** How far the page has to move before the nav goes compact. */
const COMPACT_AT = 80;

export function Nav({
  onOpenMenu,
  tuckOnScroll = false,
  menuShown = false,
}: {
  onOpenMenu: () => void;
  tuckOnScroll?: boolean;
  /** Whether the menu is on screen, opening and closing included. */
  menuShown?: boolean;
}) {
  const tucked = useScrolledPast(tuckOnScroll);
  const scrolled = useScrolledPast(!tuckOnScroll, COMPACT_AT);
  const compact = scrolled || menuShown;
  const tuck = tucked ? "pointer-events-none opacity-0" : "";
  // The top row's pieces, which the compact nav takes the place of.
  const give = compact ? "md:pointer-events-none md:opacity-0" : "";
  // The press itself is handled by UiSounds, which owns the sounds.
  const silent = useSyncExternalStore(onMuted, isSilent, () => false);
  // Inline, because globals.css gives the nav's coloured text a colour-only
  // transition that would outrank a utility class and make the fade a cut.
  const fade = { transition: "opacity 300ms ease, color 400ms ease" };

  return (
    <>
      <header
        data-site-nav
        className={`fixed top-0 left-0 z-40 flex w-full items-start justify-between gap-8 p-4 ${
          tucked ? "pointer-events-none" : ""
        }`}
        // The column the clock (and the role after it) stands on: Home's main
        // column, 262 of 1440, as a share of the bar — or, on the work pages,
        // the headline's own left edge, which sits at 184px whatever the
        // window (WorkShell's 16 + 168), so the two line up.
        style={{ ["--nav-col" as string]: tuckOnScroll ? "184px" : "18.194%" }}
      >
        {/* Behind the flat wordmark on a phone, a strip of the page's own
            ground, so the line doesn't sit on the text scrolling under it. */}
        <span
          aria-hidden
          data-shown=""
          className="nav-strip md:hidden"
        />
        {/* With the clock and the role out of the flow from `lg` up, the
            group still spans to the role's end (272 wide), so the sound toggle
            keeps its place in the row's equal gaps. */}
        <div className="flex flex-wrap items-start gap-x-16 gap-y-6 lg:min-w-[calc(var(--nav-col)+436px)] xl:min-w-[calc(var(--nav-col)+596px)] xl:flex-nowrap">
          <div className="flex items-start justify-between gap-10 lg:w-[386px]">
            <Link
              href="/"
              aria-label={`${site.name} — home`}
              data-compact={compact ? "" : undefined}
              className="nav-mark pointer-events-auto flex shrink-0 items-start gap-[3px] max-md:gap-[6px]"
            >
              <MarkWord src="/assets/mark-hyydesi-vertical-dark.svg" width={11.016} height={94.08} />
              <MarkWord src="/assets/mark-phan-vertical-dark.svg" width={10.516} height={59.695} />
            </Link>

            {/* "Working Globally" is set smaller than the rest of the row, so it
              sits 3px high; this puts its baseline on the others'. On a wide
              window it stands on the page's main column (`--nav-col`, above)
              rather than at the end of the logo's group. */}
            <LocalTimeBadge
              className={`hidden shrink-0 pt-[3px] transition-opacity duration-300 sm:flex lg:absolute lg:top-4 lg:left-[var(--nav-col)] ${tuck} ${give}`}
            />
          </div>

          {/* The role keeps its distance from the clock rather than from the
              wordmark: 340 on from it, as at 1440 (602 - 262), and 180 on a
              window too narrow for that beside the links. Placed in px it
              stayed put while the clock moved with the window, and on a very
              wide one the clock ran into it. */}
          <p
            className={`hidden font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap text-strong sm:block lg:absolute lg:top-4 lg:left-[calc(var(--nav-col)+180px)] xl:left-[calc(var(--nav-col)+340px)] ${tuck} ${give}`}
            style={fade}
          >
            {navRole}
          </p>
        </div>

        {/* `justify-between` on the row splits the space after the first group
          into equal gaps, which is how the design spaces these. */}
        <button
          type="button"
          data-sound-toggle
          aria-label={silent ? "Turn sound on" : "Mute sound"}
          aria-pressed={!silent}
          data-nav-sound
          className={`-mt-[2px] hidden shrink-0 text-strong hover:text-navy lg:block ${tuck} ${compact ? "pointer-events-none" : ""}`}
          // Going compact, its mark is taken over at once by the one that
          // travels to the circle (CompactBar); coming back, it shows again
          // once that one has travelled home.
          style={{
            transition: compact
              ? "color 400ms ease"
              : tuckOnScroll
                ? "opacity 300ms ease, color 400ms ease"
                : `opacity 0s ${TRAVEL_MS}ms, color 400ms ease`,
            opacity: compact || tucked ? 0 : 1,
          }}
        >
          <AudioLines on={!silent} size={29} />
        </button>

        {/* No padding on this group (Figma 150:10311): the square sits on the
          bar's own 16px edge like everything else, and the links share a
          baseline with the role. */}
        {/* On a phone these move into the pill at the foot (MobileBar). */}
        <div
          className={`flex shrink-0 items-center gap-6 max-md:hidden sm:gap-10 ${tuck} ${give}`}
          style={fade}
        >
          <nav className="flex items-center gap-6 font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap text-ink uppercase sm:gap-10">
            {compactNavLinks.map((link) => (
              <NavItem
                key={link.label}
                label={link.label}
                href={link.href}
                ready={link.ready}
              />
            ))}
          </nav>

          {/* Figma 198:19794 — a 20px navy square with 4px corners, centred in
            the 24px slot the hamburger used to fill. */}
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            data-sound-quiet
            className="group grid size-[24.253px] shrink-0 place-items-center"
          >
            <span
              data-menu-origin={scrolled ? undefined : ""}
              className="block size-5 rounded-[4px] bg-navy transition-transform duration-300 group-hover:scale-90"
            />
          </button>
        </div>

        {/* On a phone the sound toggle takes the top right corner, on the
            wordmark's row — centred on its line once it lies flat. */}
        <button
          type="button"
          data-sound-toggle
          aria-label={silent ? "Turn sound on" : "Mute sound"}
          aria-pressed={!silent}
          className="pointer-events-auto -mt-[5.5px] shrink-0 text-strong md:hidden"
        >
          <AudioLines on={!silent} size={22} />
        </button>
      </header>
      <CompactBar
        shown={compact}
        scrolled={scrolled}
        menuShown={menuShown}
        silent={silent}
        onOpenMenu={onOpenMenu}
      />
      <MobileBar onOpenMenu={onOpenMenu} />
    </>
  );
}

/**
 * A project page's nav, from `md` up: the compact nav's circle and pill on
 * their own, where "Back to work" (Figma 209:21371) used to be and on its
 * terms. It stays out of the way while the reader is reading on: it only
 * slides down into view when they scroll back up with the write-up's white
 * already under it, and slides back up out of it as soon as they scroll down
 * again, or up onto the hero, whose pictures it would cover. It stays while
 * the menu is up.
 */
export function ProjectNav({ onOpenMenu, menuShown }: { onOpenMenu: () => void; menuShown: boolean }) {
  const back = useShownOnTheWayBack();
  const silent = useSyncExternalStore(onMuted, isSilent, () => false);
  return (
    <CompactBar
      shown={back || menuShown}
      scrolled={back}
      menuShown={menuShown}
      silent={silent}
      onOpenMenu={onOpenMenu}
      slide
    />
  );
}

/**
 * /info's nav, from `md` up: the compact nav's circle and pill, there from the
 * start in the page's top right corner, in place of the row of links the page
 * used to draw. It stands clear of the navy strip down the page's right edge
 * (1.667cqw of the page, which is all but the window's width).
 */
export function InfoNav({ onOpenMenu, menuShown }: { onOpenMenu: () => void; menuShown: boolean }) {
  const silent = useSyncExternalStore(onMuted, isSilent, () => false);
  return (
    <CompactBar
      shown
      scrolled
      menuShown={menuShown}
      silent={silent}
      onOpenMenu={onOpenMenu}
      slide
      right="calc(1.667vw + 16px)"
    />
  );
}

/**
 * How far down the window the bar reaches (16 off the top, 47 tall, and a
 * little to spare): the write-up's top has to be above this before it shows,
 * so the bar only ever sits on the write-up's ground, never on the hero's
 * pictures.
 */
const BAR_FOOT = 72;

/**
 * True while the reader is scrolling back up a project page with its
 * write-up already up under the bar.
 *
 * The chrome outlives the page — going from one project to the next keeps it
 * mounted — so it starts over hidden on each page, and looks the write-up up
 * afresh each time rather than holding on to the first page's, which, taken
 * off the page, measures at the window's top and would read as scrolled past.
 */
function useShownOnTheWayBack() {
  const [shown, setShown] = useState(false);
  const path = usePathname();

  useEffect(() => {
    setShown(false);
    // Clamped, so a bounce past either end of the page isn't read as a turn.
    const scrolled = () =>
      Math.min(Math.max(window.scrollY, 0), document.documentElement.scrollHeight - window.innerHeight);
    let last = scrolled();
    let frame = 0;
    const update = () => {
      frame = 0;
      const writeup = document.querySelector("main [data-project-writeup]");
      const past = !!writeup && writeup.getBoundingClientRect().top < BAR_FOOT;
      // Back on the hero it goes at once, whichever way the page is moving.
      if (!past) {
        last = scrolled();
        setShown(false);
        return;
      }
      const y = scrolled();
      const delta = y - last;
      if (Math.abs(delta) < TURN_PX) return;
      last = y;
      setShown(delta < 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
    };
  }, [path]);

  return shown;
}

/**
 * The compact nav's right-hand side (Figma 538:27958): the sound toggle in a
 * frosted circle, and the dark pill — the links, "Get in touch", and the
 * portrait that opens the menu.
 *
 * It comes in as the page starts to move: the sound toggle in the top row
 * travels over to where the circle goes, the frosted circle filling in around
 * it on the way, and the pill slides down from above the window. Back at the
 * top it all goes back the way it came, and the top row's toggle takes over
 * again once its mark has arrived. Where the top row has no toggle (below
 * `lg`) the circle just fades. With `slide` — a project page, which has no top
 * row — the whole bar slides down together.
 *
 * Kept outside `data-site-nav`, whose colours turn over the footer: the pill
 * carries its own ground, so it reads the same on any page.
 *
 * While the menu is up the pill is gone — the card grew out of it and folds
 * back into it, the same dark at the same place, so it is simply swapped — and
 * the circle slides along to sit 16 off the card's left edge, raised over the
 * menu's layer so that it can still be pressed without closing it.
 */

/** How long the toggle takes to travel, and the pill to slide. */
const TRAVEL_MS = 600;
const TRAVEL = `${TRAVEL_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;

function CompactBar({
  shown,
  scrolled,
  menuShown,
  silent,
  onOpenMenu,
  slide = false,
  right,
}: {
  shown: boolean;
  scrolled: boolean;
  menuShown: boolean;
  silent: boolean;
  onOpenMenu: () => void;
  slide?: boolean;
  /** Its distance from the window's right edge, where 16 won't do. */
  right?: string;
}) {
  const pillRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const [pillWidth, setPillWidth] = useState(0);
  // Where the top row's toggle sits, from the circle's own place.
  const [home, setHome] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const pill = pillRef.current;
    if (!pill) return;
    const observer = new ResizeObserver(() => setPillWidth(pill.offsetWidth));
    observer.observe(pill);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (slide) return;
    const measure = () => {
      const top = document.querySelector<HTMLElement>("[data-nav-sound]");
      const slot = slotRef.current;
      if (!top || !slot || top.offsetWidth === 0) {
        setHome(null);
        return;
      }
      const a = top.getBoundingClientRect();
      const b = slot.getBoundingClientRect();
      setHome({
        x: a.left + a.width / 2 - (b.left + b.width / 2),
        y: a.top + a.height / 2 - (b.top + b.height / 2),
      });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [slide, pillWidth]);

  const shift = menuShown ? Math.max(0, pillWidth - PANEL_WIDTH) : 0;
  // Away, the circle waits on the top row's toggle — or, with none to wait
  // on, simply isn't there.
  const away = !shown && !slide;
  const travels = away && home !== null;

  return (
    <div
      className={`fixed top-4 right-4 hidden items-center gap-4 md:flex ${menuShown ? "z-[55]" : "z-40"} ${
        shown ? "" : "pointer-events-none"
      }`}
      style={{
        right,
        ...(slide ? { translate: shown ? "0 0" : "0 calc(-100% - 32px)", transition: `translate ${TRAVEL}` } : {}),
      }}
      inert={!shown}
    >
      <div ref={slotRef} className="relative size-[47px] shrink-0">
        <button
          type="button"
          data-sound-toggle
          aria-label={silent ? "Turn sound on" : "Mute sound"}
          aria-pressed={!silent}
          className="absolute inset-0 grid place-items-center text-[#1c1c1c]"
          style={{
            translate: travels ? `${home.x}px ${home.y}px` : `${shift}px 0`,
            opacity: away && !travels ? 0 : 1,
            transition: `translate ${TRAVEL}, opacity 300ms ease`,
          }}
        >
          {/* The frosted circle, filling in around the mark as it travels. */}
          <span
            aria-hidden
            className="absolute inset-0 rounded-full border border-white bg-white/60 shadow-[0_12px_18.1px_rgb(0_0_0/0.08)] backdrop-blur-sm"
            style={{
              opacity: away ? 0 : 1,
              scale: away ? "0.6" : "1",
              transition: `opacity 400ms ease, scale ${TRAVEL}`,
            }}
          />
          {/* Back home, the mark hands over to the top row's own once it has
              arrived, so the two never show at once. */}
          <span
            className="relative"
            style={{
              opacity: away ? 0 : 1,
              transition: away ? `opacity 0s ${TRAVEL_MS}ms` : "none",
            }}
          >
            <AudioLines on={!silent} size={29} />
          </span>
        </button>
      </div>

      <div
        ref={pillRef}
        data-menu-origin={scrolled ? "" : undefined}
        className="flex items-center gap-8 rounded-[61px] bg-[#353535] pr-2 pl-4 [filter:drop-shadow(0_8px_7.75px_rgb(0_0_0/0.2))]"
        style={{
          // While the menu is up the card has taken its place; hidden, not
          // just clear, so it doesn't catch presses meant for the card. Going
          // away it stays visible until it has slid up out of sight — but a
          // menu opened from the top of the page and closed again never
          // shows it at all: it goes from hidden to hidden.
          visibility: shown && !menuShown ? "visible" : "hidden",
          translate: slide || shown ? "0 0" : "0 calc(-100% - 32px)",
          transition: `${slide ? "" : `translate ${TRAVEL}, `}visibility 0s linear ${
            shown ? 0 : TRAVEL_MS
          }ms`,
        }}
      >
        <nav className="flex items-center gap-8 font-sans text-[12px] leading-normal font-semibold tracking-[0.24px] whitespace-nowrap text-white uppercase">
          {compactNavLinks.map((link) => (
            <span key={link.label} className="py-4">
              <NavItem label={link.label} href={link.href} ready={link.ready} hover="hover:text-[#d3b394]" />
            </span>
          ))}
        </nav>
        <div className="flex items-center gap-6">
          {/* Writes straight to Hyydesi rather than going to the footer. */}
          <a
            href={`mailto:${site.email}`}
            className="flex h-[34px] items-center rounded-[75px] border-t border-[#ffebd8] bg-gradient-to-b from-[#f5d6b9] to-[#d3b394] to-[72.392%] px-4 font-sans text-[14px] leading-normal font-semibold whitespace-nowrap text-[#1c1c1c] [filter:drop-shadow(0_4px_5.7px_rgb(0_0_0/0.12))] transition-transform duration-200 hover:-translate-y-0.5"
          >
            Get in touch
          </a>
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            data-sound-quiet
            data-menu-avatar
            className="relative size-[30px] shrink-0 overflow-hidden rounded-full transition-transform duration-300 hover:scale-110"
          >
            <Image src="/assets/menu-avatar.webp" alt="" fill sizes="30px" className="object-cover" />
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * The nav on a phone: a black pill floating over the foot of the screen with
 * the links and a two-bar menu mark. It gets out of the way while the reader
 * scrolls down the page and comes back the moment they scroll up.
 *
 * Kept outside `data-site-nav`, whose colours turn over the footer: the pill
 * carries its own ground, so it reads the same on any page.
 */
const HOME = { label: "home", href: "/", ready: true };

export function MobileBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const hidden = useHiddenWhileScrollingDown();
  const pathname = usePathname();
  const current = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div
      className="fixed inset-x-0 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 flex justify-center md:hidden"
      style={{
        pointerEvents: "none",
        translate: hidden ? "0 calc(100% + 32px)" : "0 0",
        transition: "translate 500ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <div className="flex items-center gap-2" style={{ pointerEvents: hidden ? "none" : "auto" }}>
        {/* After React Bits' Pill Nav: the bar a black pill holding a pill
            for each destination; the page you are on, and the one under the
            pointer, fill white from below as its name rolls up. */}
        <nav className="flex items-center gap-[3px] rounded-full bg-ink p-1 font-sans text-[12px] leading-none font-medium whitespace-nowrap text-white shadow-[0_8px_24px_rgb(0_0_0/0.18)] ring-1 ring-white/10">
          {/* Home leads the row here, within the thumb's reach. */}
          {[HOME, ...compactNavLinks].map((link) => (
            <PillLink key={link.label} label={link.label} href={link.href} on={current(link.href)} />
          ))}
        </nav>
        {/* The menu, a circle of its own beside the pill, as tall as it, its
            mark a four-pointed star that turns a little under the pointer.
            The menu opens out of the star. */}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          data-sound-quiet
          className="group/star grid size-10 place-items-center rounded-full bg-ink text-white shadow-[0_8px_24px_rgb(0_0_0/0.18)] ring-1 ring-white/10"
        >
          <span
            data-menu-origin
            className="block size-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/star:rotate-45"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className="block size-full">
              <path d="M12 0C12 6.627 17.373 12 24 12C17.373 12 12 17.373 12 24C12 17.373 6.627 12 0 12C6.627 12 12 6.627 12 0Z" />
            </svg>
          </span>
        </button>
      </div>
    </div>
  );
}

/**
 * One destination in the pill: a pill of its own. On it, or under the
 * pointer, a white circle swells up from below it while the name rolls up
 * and out and comes back in ink from beneath.
 */
function PillLink({ label, href, on }: { label: string; href: string; on: boolean }) {
  const roll = "translate-y-[calc(16px+0.7em)]";
  return (
    <Link
      href={href}
      aria-current={on ? "page" : undefined}
      data-on={on ? "" : undefined}
      className="group/pill relative isolate inline-flex h-8 items-center justify-center overflow-hidden rounded-full px-3 capitalize [background:linear-gradient(180deg,#2e2e2e,#1c1c1c)] [box-shadow:inset_0_0_0_1px_rgb(255_255_255/0.07),inset_0_1px_0_rgb(255_255_255/0.12)]"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute top-full left-1/2 -z-10 -mt-[100%] -ml-[100%] size-[200%] scale-0 rounded-full bg-white transition-transform duration-[360ms] ease-[cubic-bezier(0.4,0,0.2,1)] group-hover/pill:scale-100 group-hover/pill:duration-[550ms] group-hover/pill:ease-[cubic-bezier(0.22,1,0.36,1)] group-data-[on]/pill:scale-100 motion-reduce:transition-none"
      />
      <span className="transition-transform duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/pill:-translate-y-[calc(16px+0.7em)] group-hover/pill:duration-500 group-data-[on]/pill:-translate-y-[calc(16px+0.7em)] motion-reduce:transition-none">
        {label}
      </span>
      <span
        aria-hidden
        className={`absolute inset-0 inline-flex items-center justify-center text-ink transition-transform duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${roll} group-hover/pill:translate-y-0 group-hover/pill:duration-500 group-data-[on]/pill:translate-y-0 motion-reduce:transition-none`}
      >
        {label}
      </span>
    </Link>
  );
}

/** How far a scroll has to run one way before it counts as a turn. */
const TURN_PX = 6;

/**
 * True while the reader is scrolling down the page, false once they turn back
 * up or are near the top.
 */
function useHiddenWhileScrollingDown() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    // Clamped, so a bounce past either end isn't read as a turn.
    const scrolled = () =>
      Math.min(
        Math.max(window.scrollY, 0),
        document.documentElement.scrollHeight - window.innerHeight,
      );
    let last = scrolled();
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = scrolled();
      if (y < 40) {
        last = y;
        setHidden(false);
        return;
      }
      if (Math.abs(y - last) < TURN_PX) return;
      setHidden(y > last);
      last = y;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
    };
  }, []);
  return hidden;
}

/**
 * Destinations the site doesn't have yet read the same but don't navigate.
 * The rest scramble and settle under the pointer, as the menu's do.
 */
function NavItem({
  label,
  href,
  ready,
  hover = "hover:text-navy",
}: {
  label: string;
  href: string;
  ready: boolean;
  hover?: string;
}) {
  if (!ready) {
    return (
      <span aria-disabled className="cursor-default">
        {label}
      </span>
    );
  }
  return (
    <HackyLink
      href={href}
      label={label}
      className={`transition-colors duration-300 ${hover}`}
    />
  );
}

/**
 * One word of the wordmark, drawn standing (it reads bottom to top). On a
 * phone it lies flat from the first paint: its box swaps its width and height
 * and the word turns a quarter back to upright inside it, so the pair sit on
 * one line (`.mark-word` in globals.css — CSS, so it never shows standing
 * first).
 */
function MarkWord({ src, width, height }: { src: string; width: number; height: number }) {
  return (
    <span
      className="mark-word relative block shrink-0"
      style={{ ["--mw" as string]: `${width}px`, ["--mh" as string]: `${height}px` }}
    >
      <span
        className="absolute top-1/2 left-1/2 block"
        style={{ width, height, translate: "-50% -50%" }}
      >
        <Image src={src} alt="" fill sizes="12px" priority className="max-w-none" />
      </span>
    </span>
  );
}

/** Whether the page has scrolled past `px` off its top; always false when not `active`. */
function useScrolledPast(active: boolean, px = 8) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    if (!active) {
      setPast(false);
      return;
    }
    const update = () => setPast(window.scrollY > px);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [active, px]);
  return past;
}
