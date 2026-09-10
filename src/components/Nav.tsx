"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { compactNavLinks, languages, navLinks, navRole, site } from "@/data/site";
import { AudioLines } from "./AudioLines";
import { LocalTimeBadge } from "./LocalTimeBadge";

/** How far the page has to move before the bar takes its compact form. */
const COLLAPSE_AT = 80;

/** A long settle, so the swap glides to a stop instead of snapping. */
const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

/** Gap between one line of the list leaving and the next. */
const STAGGER = 75;

/**
 * Tailwind v4 puts these offsets on the `translate` and `scale` properties,
 * not on `transform` — a transition that lists `transform` animates nothing
 * and the element snaps into place. Name the real properties.
 */
const MOVE = "transition-[opacity,translate,scale]";

/**
 * The navigation (Figma 150:10274 / 150:10275). It is pinned, transparent and
 * has two states driven by scroll position:
 *
 * - at rest — the vertical wordmark in navy, the clock and contact line, and
 *   the five-item list under a "Menu" label;
 * - collapsed — the same left-hand block, the wordmark in graphite, and a
 *   single "work" link beside the hamburger.
 *
 * The two right-hand blocks are stacked in one corner. Collapsing retracts the
 * list upward a line at a time — bottom entry first — and only then does the
 * pill arrive; expanding runs the other way, the pill leaving before the list
 * unfolds downward. Staggering the lines is what keeps the swap from reading
 * as a single hard cut.
 *
 * Figma only draws the 1440 frame. Narrower than `sm` there isn't room for the
 * clock and the contact line, so those drop out — the overlay carries them.
 */
export function Nav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const onScroll = () => setCollapsed(window.scrollY > COLLAPSE_AT);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The "Menu" label plus one line per link. Collapsing plays the sequence in
  // reverse so the list gathers up into the label it sits under.
  const lineCount = navLinks.length + 1;
  const lineDelay = (index: number) =>
    `${(collapsed ? lineCount - 1 - index : index) * STAGGER}ms`;

  return (
    <header className="intro-fade fixed top-0 left-0 z-40 flex w-full items-start justify-between gap-8 p-4">
      <div className="flex flex-wrap items-start gap-x-16 gap-y-6 xl:flex-nowrap xl:gap-x-[200px]">
        <div className="flex items-start justify-between gap-10 lg:w-[386px]">
          <Link
            href="/"
            aria-label={`${site.name} — home`}
            className="flex shrink-0 items-start gap-[3px]"
          >
            <Mark name="hyydesi" className="h-[94.08px] w-[11.016px]" collapsed={collapsed} />
            <Mark name="phan" className="h-[59.695px] w-[10.516px]" collapsed={collapsed} />
          </Link>

          <LocalTimeBadge className="hidden shrink-0 sm:flex" />
        </div>

        <p className="hidden font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap text-strong sm:block">
          {navRole}
        </p>
      </div>

      {/* `justify-between` on the row splits the space after the first group
          into three equal gaps, which is how the design spaces these. */}
      <p className="hidden font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap lg:block">
        {languages.map((lang, i) => (
          <span key={lang.code} className={lang.active ? "text-strong" : "text-faint"}>
            {i > 0 ? " / " : ""}
            {lang.code}
          </span>
        ))}
      </p>

      <button
        type="button"
        aria-label="Toggle sound"
        className="hidden shrink-0 text-strong hover:text-navy lg:block"
      >
        <AudioLines size={29} />
      </button>

      <div className="relative flex shrink-0 flex-col items-end sm:w-[140px]">
        {/* The block itself only stops taking clicks — every line fades on its
            own clock, which a container-wide fade would paint over. */}
        <div
          className={[
            "flex flex-col items-end gap-2",
            collapsed ? "pointer-events-none" : "",
          ].join(" ")}
        >
          <Line collapsed={collapsed} delay={lineDelay(0)}>
            <button
              type="button"
              onClick={onOpenMenu}
              className="font-mono text-[14.147px] leading-normal tracking-[0.2829px] text-muted transition-colors duration-300 hover:text-strong"
            >
              Menu
            </button>
          </Line>

          <nav className="hidden w-full flex-col gap-1 text-right font-sans text-[16px] leading-normal font-semibold text-strong uppercase sm:flex">
            {navLinks.map((link, i) => (
              <Line key={link.label} collapsed={collapsed} delay={lineDelay(i + 1)}>
                <NavItem label={link.label} href={link.href} ready={link.ready} />
              </Line>
            ))}
          </nav>
        </div>

        {/* Waits for the list to finish gathering before it appears, and gets
            out of the way first on the return trip. */}
        <div
          className={[
            "absolute top-0 right-0 flex w-[140px] items-center gap-10 px-4 py-2",
            `transition-[opacity,translate,scale] duration-[900ms] ${EASE}`,
            collapsed
              ? "translate-y-0 scale-100 opacity-100"
              : "pointer-events-none translate-y-2 scale-[0.98] opacity-0",
          ].join(" ")}
          style={{ transitionDelay: collapsed ? `${lineCount * STAGGER}ms` : "0ms" }}
        >
          <nav className="flex items-center font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap text-ink uppercase">
            {compactNavLinks.map((link) => (
              <NavItem key={link.label} label={link.label} href={link.href} ready={link.ready} />
            ))}
          </nav>

          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            aria-expanded={false}
            className="relative size-[24.253px] shrink-0 overflow-hidden"
          >
            <span className="absolute top-[10.66px] left-[2.87px] block h-[4.09px] w-[18.522px]">
              <Image src="/assets/icon-menu.svg" alt="" fill sizes="24px" className="max-w-none" />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}

/** One line of the resting list, rising out of and settling back into place. */
function Line({
  collapsed,
  delay,
  children,
}: {
  collapsed: boolean;
  delay: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={[
        `block ${MOVE} duration-[650ms] ${EASE}`,
        collapsed ? "-translate-y-1.5 opacity-0" : "translate-y-0 opacity-100",
      ].join(" ")}
      style={{ transitionDelay: delay }}
    >
      {children}
    </span>
  );
}

/**
 * The wordmark is navy at rest and graphite once the bar collapses. Figma
 * exports the two colourways as separate files, so they are stacked and
 * crossfaded rather than recoloured.
 */
function Mark({
  name,
  className,
  collapsed,
}: {
  name: "hyydesi" | "phan";
  className: string;
  collapsed: boolean;
}) {
  return (
    <span className={`relative block ${className}`}>
      <Image
        src={`/assets/mark-${name}-vertical.svg`}
        alt=""
        fill
        sizes="12px"
        priority
        className={`max-w-none transition-opacity duration-[900ms] ${EASE} ${collapsed ? "opacity-0" : "opacity-100"}`}
      />
      <Image
        src={`/assets/mark-${name}-vertical-dark.svg`}
        alt=""
        fill
        sizes="12px"
        className={`max-w-none transition-opacity duration-[900ms] ${EASE} ${collapsed ? "opacity-100" : "opacity-0"}`}
      />
    </span>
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
