"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { compactNavLinks, navRole, site } from "@/data/site";
import { AudioLines } from "./AudioLines";
import { LocalTimeBadge } from "./LocalTimeBadge";
import { HackyLink } from "./ScrambleText";
import { isMuted, onMuted } from "./soundStore";

/**
 * The navigation (Figma 150:10275). Pinned and transparent, and the same on
 * every page at every scroll position: the vertical wordmark in graphite, the
 * clock, the role line and the sound toggle, and at the right the links
 * beside the navy square that opens the menu.
 *
 * Figma only draws the 1440 frame. Narrower than `sm` there isn't room for the
 * clock and the role line, so those drop out — the overlay carries them.
 *
 * On a phone the wordmark lies down once the page has moved: each word turns
 * upright and the two run on one line, a compact mark for the reading that
 * follows (MarkWord). Back at the top it stands up again.
 *
 * With `tuckOnScroll`, everything but the wordmark fades out once the page has
 * moved and comes back at the top. The work pages use it: the service row
 * takes the nav's place at the top of the window as the page scrolls. The
 * header is full width and stays in front, so while tucked it lets clicks
 * through to the row underneath; only the wordmark still takes them.
 */
export function Nav({
  onOpenMenu,
  tuckOnScroll = false,
}: {
  onOpenMenu: () => void;
  tuckOnScroll?: boolean;
}) {
  const tucked = useScrolledPast(tuckOnScroll);
  const flat = useScrolledPast(useIsPhone());
  const tuck = tucked ? "pointer-events-none opacity-0" : "";
  // The press itself is handled by UiSounds, which owns the sounds.
  const muted = useSyncExternalStore(onMuted, isMuted, () => false);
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
      >
        {/* Behind the flat wordmark on a phone, a strip of the page's own
            ground, so the line doesn't sit on the text scrolling under it. */}
        <span
          aria-hidden
          data-shown={flat ? "" : undefined}
          className="nav-strip md:hidden"
        />
        <div className="flex flex-wrap items-start gap-x-16 gap-y-6 xl:flex-nowrap xl:gap-x-[200px]">
          <div className="flex items-start justify-between gap-10 lg:w-[386px]">
            <Link
              href="/"
              aria-label={`${site.name} — home`}
              className="pointer-events-auto flex shrink-0 items-start"
              style={{
                gap: flat ? 6 : 3,
                transition: `gap ${MARK_MS}ms ${MARK_EASE}`,
              }}
            >
              <MarkWord
                src="/assets/mark-hyydesi-vertical-dark.svg"
                width={11.016}
                height={94.08}
                flat={flat}
              />
              <MarkWord
                src="/assets/mark-phan-vertical-dark.svg"
                width={10.516}
                height={59.695}
                flat={flat}
              />
            </Link>

            {/* "Working Globally" is set smaller than the rest of the row, so it
              sits 3px high; this puts its baseline on the others'. */}
            <LocalTimeBadge
              className={`hidden shrink-0 pt-[3px] transition-opacity duration-300 sm:flex ${tuck}`}
            />
          </div>

          <p
            className={`hidden font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap text-strong sm:block ${tuck}`}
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
          aria-label={muted ? "Turn sound on" : "Mute sound"}
          aria-pressed={!muted}
          className={`-mt-[2px] hidden shrink-0 text-strong hover:text-navy lg:block ${tuck}`}
          style={fade}
        >
          <AudioLines on={!muted} size={29} />
        </button>

        {/* No padding on this group (Figma 150:10311): the square sits on the
          bar's own 16px edge like everything else, and the links share a
          baseline with the role. */}
        {/* On a phone these move into the pill at the foot (MobileBar). */}
        <div
          className={`flex shrink-0 items-center gap-6 max-md:hidden sm:gap-10 ${tuck}`}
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
              data-menu-origin
              className="block size-5 rounded-[4px] bg-navy transition-transform duration-300 group-hover:scale-90"
            />
          </button>
        </div>

        {/* On a phone the sound toggle takes the top right corner, on the
            wordmark's row — centred on its line once it lies flat. */}
        <button
          type="button"
          data-sound-toggle
          aria-label={muted ? "Turn sound on" : "Mute sound"}
          aria-pressed={!muted}
          className="pointer-events-auto -mt-[5.5px] shrink-0 text-strong md:hidden"
        >
          <AudioLines on={!muted} size={22} />
        </button>
      </header>
      <MobileBar onOpenMenu={onOpenMenu} />
    </>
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

  return (
    <div
      className="fixed inset-x-0 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 flex justify-center md:hidden"
      style={{
        pointerEvents: "none",
        translate: hidden ? "0 calc(100% + 32px)" : "0 0",
        transition: "translate 500ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <div
        className="flex items-center gap-5 rounded-full bg-ink py-3 pr-3 pl-5 font-sans text-[14px] leading-none font-semibold tracking-[0.28px] whitespace-nowrap text-white uppercase shadow-[0_8px_24px_rgb(0_0_0/0.18)] ring-1 ring-white/10"
        style={{ pointerEvents: hidden ? "none" : "auto" }}
      >
        {/* Home leads the row here, within the thumb's reach. */}
        <nav className="flex items-center gap-5">
          {[HOME, ...compactNavLinks].map((link) => (
            <NavItem
              key={link.label}
              label={link.label}
              href={link.href}
              ready={link.ready}
            />
          ))}
        </nav>
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          data-sound-quiet
          className="grid size-8 place-items-center rounded-full bg-white/10"
        >
          {/* Two bars: the menu. The menu opens out of this mark. */}
          <span data-menu-origin className="flex w-4 flex-col gap-[5px]">
            <span className="block h-[2px] rounded-full bg-white" />
            <span className="block h-[2px] rounded-full bg-white" />
          </span>
        </button>
      </div>
    </div>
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
}: {
  label: string;
  href: string;
  ready: boolean;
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
      className="transition-colors duration-300 hover:text-navy"
    />
  );
}

const MARK_MS = 500;
const MARK_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * One word of the wordmark, drawn standing (it reads bottom to top). Laid
 * `flat`, its box swaps its width and height and the word turns a quarter
 * back to upright inside it, so the pair settle onto one line as they turn.
 */
function MarkWord({
  src,
  width,
  height,
  flat,
}: {
  src: string;
  width: number;
  height: number;
  flat: boolean;
}) {
  const ease = `${MARK_MS}ms ${MARK_EASE}`;
  return (
    <span
      className="relative block shrink-0"
      style={{
        width: flat ? height : width,
        height: flat ? width : height,
        transition: `width ${ease}, height ${ease}`,
      }}
    >
      <span
        className="absolute top-1/2 left-1/2 block"
        style={{
          width,
          height,
          translate: "-50% -50%",
          rotate: flat ? "90deg" : "0deg",
          transition: `rotate ${ease}`,
        }}
      >
        <Image
          src={src}
          alt=""
          fill
          sizes="12px"
          priority
          className="max-w-none"
        />
      </span>
    </span>
  );
}

/** Whether the window is phone-sized (narrower than `md`). */
function useIsPhone() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(max-width: 767px)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(max-width: 767px)").matches,
    () => false,
  );
}

/** Whether the page has scrolled off its top; always false when not `active`. */
function useScrolledPast(active: boolean) {
  const [past, setPast] = useState(false);
  useEffect(() => {
    if (!active) {
      setPast(false);
      return;
    }
    const update = () => setPast(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [active]);
  return past;
}
