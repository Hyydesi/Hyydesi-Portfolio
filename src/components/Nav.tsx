"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { compactNavLinks, languages, navRole, site } from "@/data/site";
import { AudioLines } from "./AudioLines";
import { LocalTimeBadge } from "./LocalTimeBadge";
import { isMuted, onMuted } from "./soundStore";

/**
 * The navigation (Figma 150:10275). Pinned and transparent, and the same on
 * every page at every scroll position: the vertical wordmark in graphite, the
 * clock, the role line, the language switch and the sound toggle, and at the
 * right the links beside the navy square that opens the menu.
 *
 * Figma only draws the 1440 frame. Narrower than `sm` there isn't room for the
 * clock and the role line, so those drop out — the overlay carries them.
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
  const tuck = tucked ? "pointer-events-none opacity-0" : "";
  // The press itself is handled by UiSounds, which owns the sounds.
  const muted = useSyncExternalStore(onMuted, isMuted, () => false);
  // Inline, because globals.css gives the nav's coloured text a colour-only
  // transition that would outrank a utility class and make the fade a cut.
  const fade = { transition: "opacity 300ms ease, color 400ms ease" };

  return (
    <header
      data-site-nav
      className={`fixed top-0 left-0 z-40 flex w-full items-start justify-between gap-8 p-4 ${
        tucked ? "pointer-events-none" : ""
      }`}
    >
      <div className="flex flex-wrap items-start gap-x-16 gap-y-6 xl:flex-nowrap xl:gap-x-[200px]">
        <div className="flex items-start justify-between gap-10 lg:w-[386px]">
          <Link
            href="/"
            aria-label={`${site.name} — home`}
            className="pointer-events-auto flex shrink-0 items-start gap-[3px]"
          >
            <span className="relative block h-[94.08px] w-[11.016px]">
              <Image
                src="/assets/mark-hyydesi-vertical-dark.svg"
                alt=""
                fill
                sizes="12px"
                priority
                className="max-w-none"
              />
            </span>
            <span className="relative block h-[59.695px] w-[10.516px]">
              <Image
                src="/assets/mark-phan-vertical-dark.svg"
                alt=""
                fill
                sizes="12px"
                priority
                className="max-w-none"
              />
            </span>
          </Link>

          {/* "Working Globally" is set smaller than the rest of the row, so it
              sits 3px high; this puts its baseline on the others'. */}
          <LocalTimeBadge className={`hidden shrink-0 pt-[3px] transition-opacity duration-300 sm:flex ${tuck}`} />
        </div>

        <p
          className={`hidden font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap text-strong sm:block ${tuck}`}
          style={fade}
        >
          {navRole}
        </p>
      </div>

      {/* `justify-between` on the row splits the space after the first group
          into three equal gaps, which is how the design spaces these. The
          slash belongs to the inactive language, so it greys out with it. */}
      <p
        className={`hidden font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap lg:block ${tuck}`}
        style={fade}
      >
        {languages.map((lang, i) => (
          <span key={lang.code} className={lang.active ? "text-strong" : "text-faint"}>
            {lang.code}
            {i < languages.length - 1 ? " / " : ""}
          </span>
        ))}
      </p>

      <button
        type="button"
        data-sound-toggle
        aria-label={muted ? "Turn sound on" : "Mute sound"}
        aria-pressed={!muted}
        className={`-mt-[2px] hidden shrink-0 text-strong hover:text-navy lg:block ${tuck}`}
        style={fade}
      >
        <AudioLines size={29} className={muted ? "audio-lines-muted" : ""} />
      </button>

      {/* No padding on this group (Figma 150:10311): the square sits on the
          bar's own 16px edge like everything else, and WORK and INFO share a
          baseline with the role and the languages. */}
      <div className={`flex shrink-0 items-center gap-6 sm:gap-10 ${tuck}`} style={fade}>
        <nav className="flex items-center gap-6 font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap text-ink uppercase sm:gap-10">
          {compactNavLinks.map((link) => (
            <NavItem key={link.label} label={link.label} href={link.href} ready={link.ready} />
          ))}
        </nav>

        {/* Figma 198:19794 — a 20px navy square with 4px corners, centred in
            the 24px slot the hamburger used to fill. */}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="group grid size-[24.253px] shrink-0 place-items-center"
        >
          <span className="block size-5 rounded-[4px] bg-navy transition-transform duration-300 group-hover:scale-90" />
        </button>
      </div>
    </header>
  );
}

/** Destinations the site doesn't have yet read the same but don't navigate. */
function NavItem({ label, href, ready }: { label: string; href: string; ready: boolean }) {
  if (!ready) {
    return (
      <span aria-disabled className="cursor-default">
        {label}
      </span>
    );
  }
  return (
    <Link href={href} className="transition-colors duration-300 hover:text-navy">
      {label}
    </Link>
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
