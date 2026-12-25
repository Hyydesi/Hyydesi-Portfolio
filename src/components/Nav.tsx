"use client";

import { SCRIPT_VIEWBOX, scriptStrokes } from "./hyydesiScript";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type CSSProperties, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { compactNavLinks, navRole, site } from "@/data/site";
import { LocalTimeBadge } from "./LocalTimeBadge";
import { PANEL_WIDTH } from "./MenuOverlay";
import { HackyLink } from "./ScrambleText";
import { SoundWave } from "./SoundWave";
import { useMouseStage, useTablet } from "./stage";
import { SquareCursor } from "./SquareCursor";
import { isSilent, onMuted } from "./soundStore";
import { MarkImage } from "@/components/MarkImage";
import { BackLink } from "./BackLink";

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
 * A tablet has the compact nav's sound and white Menu button from the start,
 * in place of the links; only the clock gives way as the page moves.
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
  // Only the desktop frame under a mouse tucks: a tablet, held either way,
  // would be left without a menu, so there the nav goes compact on every page
  // and the row rides under it.
  const stage = useMouseStage();
  const tablet = useTablet();
  const tucks = tuckOnScroll && stage;
  const tucked = useScrolledPast(tucks);
  const scrolled = useScrolledPast(!tucks, COMPACT_AT);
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
        className={`fixed top-0 left-0 z-40 flex w-full items-start justify-between gap-8 p-4 lg:gap-4 xl:gap-8 tab:pointer-events-none tab:px-6 tab:pt-[17px] ${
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
        {/* And on a tablet the same, once the page has moved under it. */}
        <span aria-hidden data-shown={compact ? "" : undefined} className={`nav-strip hidden tab:block ${tuckOnScroll ? "lg:pointer-coarse:block" : ""}`} />
        {/* With the clock and the role out of the flow from `lg` up, the
            group still spans to the role's end (272 wide), so the sound toggle
            keeps its place in the row's equal gaps. */}
        <div className="flex flex-wrap items-start gap-x-16 gap-y-6 lg:min-w-[calc(var(--nav-col)+436px)] xl:min-w-[calc(var(--nav-col)+596px)] xl:flex-nowrap">
          <div className="flex items-start justify-between gap-10 lg:w-[386px]">
            <span className="relative shrink-0">
              <Link
                href="/"
                aria-label={`${site.name} — home`}
                data-compact={compact ? "" : undefined}
                className="nav-mark pointer-events-auto flex shrink-0 items-start gap-px max-md:gap-[3px]"
              >
                <MarkWord src="/assets/mark-hyydesi-vertical-dark.svg" width={14.322} height={108.381} />
                <MarkWord src="/assets/mark-phan-vertical-dark.svg" width={14.036} height={86.008} />
              </Link>
              {/* Hovered, "Hyydesi" is written over it by hand, stroke by
                  stroke and a little slanted (Figma 922:22327; .mark-script
                  in globals.css). */}
              <svg aria-hidden viewBox={SCRIPT_VIEWBOX} className="mark-script">
                {scriptStrokes.map((stroke) => (
                  <path
                    key={stroke.at}
                    d={stroke.d}
                    style={{
                      ["--from" as string]: stroke.across ? "inset(0 100% 0 0)" : "inset(0 0 100% 0)",
                      ["--at" as string]: `${stroke.at}ms`,
                      ["--ms" as string]: `${stroke.ms}ms`,
                    }}
                  />
                ))}
              </svg>
            </span>

            {/* "Working Globally" is set smaller than the rest of the row, so it
              sits 3px high; this puts its baseline on the others'. On a wide
              window it stands on the page's main column (`--nav-col`, above)
              rather than at the end of the logo's group. */}
            <LocalTimeBadge
              className={`hidden shrink-0 pt-[3px] transition-opacity duration-300 sm:flex tab:ml-20 tab:pt-0 lg:absolute lg:top-4 lg:left-[var(--nav-col)] ${tuck} ${give}`}
            />
          </div>

          {/* The role keeps its distance from the clock rather than from the
              wordmark: 340 on from it, as at 1440 (602 - 262), and 180 on a
              window too narrow for that beside the links. Placed in px it
              stayed put while the clock moved with the window, and on a very
              wide one the clock ran into it. */}
          <p
            className={`hidden font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap text-strong lg:block lg:absolute lg:top-4 lg:left-[calc(var(--nav-col)+180px)] xl:left-[calc(var(--nav-col)+340px)] ${tuck} ${give}`}
            style={fade}
          >
            {navRole}
          </p>
        </div>

        {/* `justify-between` on the row splits the space after the first group
          into equal gaps, which is how the design spaces these. */}
        {/* The sound control, as the compact bar has it. Going compact it
            gives way to the bar's own, and comes back as that goes. */}
        <SoundControl
          silent={silent}
          active={!compact && !tucked && !tablet}
          className={`tap hidden shrink-0 lg:flex ${tuck} ${compact ? "pointer-events-none" : ""}`}
          style={{ transition: "opacity 300ms ease, color 400ms ease", opacity: compact || tucked ? 0 : 1 }}
        />

        {/* No padding on this group (Figma 150:10311): the square sits on the
          bar's own 16px edge like everything else, and the links share a
          baseline with the role. */}
        {/* On a phone these move into the pill at the foot (MobileBar); on a
            tablet the Menu button stands for them. */}
        <div
          className={`flex shrink-0 items-center gap-6 max-lg:hidden lg:gap-7 xl:gap-10 ${tuck} ${give}`}
          style={fade}
        >
          <nav className="flex items-center gap-6 font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap text-ink uppercase lg:gap-7 xl:gap-10">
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
            className="tap group grid size-[24.253px] shrink-0 place-items-center"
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
          data-sound
          className="pointer-events-auto -mt-[1px] shrink-0 text-strong md:hidden"
        >
          <SoundWave on={!silent} />
        </button>
      </header>
      <CompactBar
        shown={compact || tablet}
        scrolled={scrolled || tablet}
        menuShown={menuShown}
        silent={silent}
        onOpenMenu={onOpenMenu}
      />
      <MobileBar onOpenMenu={onOpenMenu} />
    </>
  );
}

/**
 * A project page's nav, from `md` up: a bar of the page's own ground right
 * across the top, the way back on its left and the compact nav's sound and
 * menu on its right. The hero draws its own way back, so the bar waits until
 * the write-up has come up under it, then slides down and stays for the rest
 * of the page; it goes again on the way back up onto the hero, whose pictures
 * it would cover.
 */
export function ProjectNav({ onOpenMenu, menuShown }: { onOpenMenu: () => void; menuShown: boolean }) {
  const reading = useWriteupReached();
  const silent = useSyncExternalStore(onMuted, isSilent, () => false);
  return (
    <>
      <div
        className={`fixed inset-x-0 top-0 z-40 hidden h-14 items-center bg-canvas px-4 shadow-[0_1px_0_var(--color-rule)] md:flex tab:h-16 tab:px-6 ${
          reading ? "" : "pointer-events-none"
        }`}
        style={{
          translate: reading ? "0 0" : "0 calc(-100% - 1px)",
          visibility: reading ? "visible" : "hidden",
          transition: `translate ${TRAVEL}, visibility 0s linear ${reading ? 0 : TRAVEL_MS}ms`,
        }}
        inert={!reading}
      >
        {/* The Menu button's twin, an arrow ahead of the word. */}
        <BackLink
          href="/"
          overProjects
          readAgain={reading}
          className="tap group/menu btn-wipe flex h-6 items-center justify-center gap-1.5 bg-white px-2.5 font-sans text-[14px] leading-none font-semibold tracking-[0.28px] text-[#353535] uppercase [--wipe-ink:white] [--wipe:#1c1c1c] tab:h-9 tab:gap-2 tab:px-3.5 tab:text-[16px]"
        >
          <svg aria-hidden viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-3 tab:size-3.5">
            <path d="M11 6H1.5M5.5 1.5 1 6l4.5 4.5" />
          </svg>
          <RollingWord text="Back" />
        </BackLink>
      </div>
      <CompactBar
        shown={reading || menuShown}
        scrolled={reading}
        menuShown={menuShown}
        silent={silent}
        onOpenMenu={onOpenMenu}
        slide
      />
    </>
  );
}

/**
 * /info's nav on a tablet: the compact nav's sound and menu, there from the
 * start in the page's top right corner. The page draws its own wordmark across
 * from them; once it moves, the strip of the page's ground comes in behind
 * the lot.
 */
export function InfoNav({ onOpenMenu, menuShown }: { onOpenMenu: () => void; menuShown: boolean }) {
  const silent = useSyncExternalStore(onMuted, isSilent, () => false);
  const moved = useScrolledPast(true);
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-30 hidden tab:block">
        <span data-shown={moved ? "" : undefined} className="nav-strip" />
      </div>
      <CompactBar
        shown
        scrolled
        menuShown={menuShown}
        silent={silent}
        onOpenMenu={onOpenMenu}
        slide
      />
    </>
  );
}

/**
 * How far down the window the project bar reaches, or a little less: the
 * write-up's top has to be above this before it shows, so the bar only ever
 * sits on the write-up's ground, never on the hero's pictures.
 */
const BAR_FOOT = 48;

/**
 * True from where a project's write-up has come up under the bar to the foot
 * of the page.
 *
 * The chrome outlives the page — going from one project to the next keeps it
 * mounted — so it starts over hidden on each page, and looks the write-up up
 * afresh each time rather than holding on to the first page's, which, taken
 * off the page, measures at the window's top and would read as scrolled past.
 */
function useWriteupReached() {
  const [reached, setReached] = useState(false);
  const path = usePathname();

  useEffect(() => {
    setReached(false);
    let frame = 0;
    const update = () => {
      frame = 0;
      const writeup = document.querySelector("main [data-project-writeup]");
      setReached(!!writeup && writeup.getBoundingClientRect().top < BAR_FOOT);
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

  return reached;
}

/**
 * The compact nav's right-hand side (Figma 809:30411): "Sound:" with its wave
 * (SoundWave), and 20 along a small white "Menu" box that opens the menu.
 * Over the sound control the cursor turns to a sand square with the state
 * beside it, "On" or "Off" (SquareCursor), and the word "Sound:" rolls its
 * letters over.
 *
 * It comes down from above the window as the page starts to move and goes
 * back up at the top; the top row's own sound mark gives way to it meanwhile.
 * With `slide` — a project page or /info, which have no top row of their
 * own — that is the whole of it.
 *
 * Kept outside `data-site-nav`, whose colours turn over the footer: the box
 * carries its own ground, so it reads the same on any page.
 *
 * While the menu is up the box is gone — the card grew out of it and folds
 * back into it — and the sound control slides along to sit 20 off the card's
 * left edge, raised over the menu's layer so that it can still be pressed
 * without closing it.
 */

/** How long the bar takes to come down or go back up. */
const TRAVEL_MS = 600;
const TRAVEL = `${TRAVEL_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
const GAP = 20;

function CompactBar({
  shown,
  scrolled,
  menuShown,
  silent,
  onOpenMenu,
}: {
  shown: boolean;
  scrolled: boolean;
  menuShown: boolean;
  silent: boolean;
  onOpenMenu: () => void;
  slide?: boolean;
}) {
  const menuRef = useRef<HTMLButtonElement>(null);
  const [menuWidth, setMenuWidth] = useState(60);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const observer = new ResizeObserver(() => setMenuWidth(menu.offsetWidth));
    observer.observe(menu);
    return () => observer.disconnect();
  }, []);

  // With the menu up, the sound control moves left to clear the card, which
  // grows from the box's right edge.
  const shift = menuShown ? -Math.max(0, PANEL_WIDTH - menuWidth) : 0;

  return (
    <div
      className={`fixed top-4 right-4 hidden items-center md:flex tab:top-[14px] tab:right-6 ${menuShown ? "z-[55]" : "z-40"} ${
        shown ? "" : "pointer-events-none"
      }`}
      style={{
        gap: GAP,
        translate: shown ? "0 0" : "0 calc(-100% - 32px)",
        transition: `translate ${TRAVEL}`,
      }}
      inert={!shown}
    >
      <SoundControl
        silent={silent}
        active={shown}
        onCard={menuShown}
        className="tap"
        style={{ translate: `${shift}px 0`, transition: `translate ${TRAVEL}, color 400ms ease` }}
      />

      <button
        ref={menuRef}
        type="button"
        onClick={onOpenMenu}
        aria-label="Open menu"
        data-sound-quiet
        data-menu-origin={scrolled ? "" : undefined}
        className="tap group/menu btn-wipe flex h-6 w-[60px] items-center justify-center bg-white font-sans text-[14px] leading-none font-semibold tracking-[0.28px] text-[#353535] tab:h-9 tab:w-[76px] tab:text-[16px] uppercase [--wipe-ink:white] [--wipe:#1c1c1c]"
        style={{
          // While the menu is up the card has taken its place; hidden, not
          // just clear, so it doesn't catch presses meant for the card.
          visibility: shown && !menuShown ? "visible" : "hidden",
          transition: `visibility 0s linear ${shown ? 0 : TRAVEL_MS}ms`,
        }}
      >
        <RollingWord text="Menu" />
      </button>
    </div>
  );
}

/**
 * The sound control (Figma 809:30431): "Sound:" in Inter Semibold 12 caps and
 * its wave (SoundWave), 8 apart. Over it the cursor turns to a navy square
 * with what a press will do beside it — "Off" while the sound plays, "On"
 * while it is quiet (SquareCursor) — and the word rolls
 * its letters over. Pressed, it turns the sound off, or on again (UiSounds
 * does the toggling, for anything marked `data-sound-toggle`; `data-sound`
 * tells it this counts as a control, which its hidden arrow would otherwise
 * hide).
 */
export function SoundControl({
  silent,
  active,
  onCard = false,
  className = "",
  style,
}: {
  silent: boolean;
  /** Whether it is the one on show, which the cursor answers to. */
  active: boolean;
  /** Sitting on the open menu's white card, where it keeps its ink over the footer too. */
  onCard?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const [over, setOver] = useState(false);
  const [fine, setFine] = useState(false);
  useEffect(() => setFine(window.matchMedia("(hover: hover) and (pointer: fine)").matches), []);
  return (
    <button
      type="button"
      data-sound-toggle
      data-sound
      data-sound-control
      data-on-card={onCard || undefined}
      aria-label={silent ? "Turn sound on" : "Mute sound"}
      aria-pressed={!silent}
      onPointerEnter={() => setOver(true)}
      onPointerLeave={() => setOver(false)}
      className={`group/sound flex h-6 items-center gap-2 text-[#171717] ${fine ? "cursor-none" : ""} ${className}`}
      style={style}
    >
      <RollingWord text="Sound:" className="font-sans text-[12px] leading-none font-semibold tracking-[0.24px] uppercase tab:text-[14px]" />
      <SoundWave on={!silent} />
      {/* What a press will do: "On" while it is quiet, "Off" while it plays. */}
      <SquareCursor shown={fine && over && active} label={silent ? "On" : "Off"} />
    </button>
  );
}

/**
 * A word whose letters roll over under the pointer, after quynh.moe's: each
 * letter goes up out of its line and its twin comes up from below, a beat
 * after the one before. It rolls on its nearest `group` hovering (the
 * control it sits in).
 */
export function RollingWord({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span aria-hidden className={`flex ${className}`}>
      {[...text].map((ch, i) => (
        <span key={i} className="relative block overflow-hidden">
          <span
            className="block transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/sound:-translate-y-[110%] group-hover/menu:-translate-y-[110%]"
            style={{ transitionDelay: `${i * 25}ms` }}
          >
            {ch}
          </span>
          <span
            className="absolute inset-0 block translate-y-[110%] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/sound:translate-y-0 group-hover/menu:translate-y-0"
            style={{ transitionDelay: `${i * 25}ms` }}
          >
            {ch}
          </span>
        </span>
      ))}
    </span>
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
 * pointer, white runs in across it from the left (the site's button wipe,
 * globals.css .btn-wipe) while the name rolls up and out and comes back in
 * ink from beneath.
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
        className="pointer-events-none absolute inset-0 -z-10 bg-white [clip-path:inset(0_100%_0_0)] transition-[clip-path] duration-(--wipe-ms) ease-(--wipe-ease) group-hover/pill:[clip-path:inset(0)] group-data-[on]/pill:[clip-path:inset(0)] motion-reduce:transition-none"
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
      className={`tap transition-colors duration-300 ${hover}`}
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
        <MarkImage src={src} sizes="12px" priority />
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
