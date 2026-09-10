"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { navLinks, site } from "@/data/site";
import { LocalTimeBadge } from "./LocalTimeBadge";
import { SocialIcons } from "./SocialIcons";

/** Long, decelerating settle — the panel coasts to a stop rather than landing. */
const EASE = "ease-[cubic-bezier(0.16,1,0.3,1)]";

/**
 * How long the panel travels alone before its contents start arriving. Kept
 * well under the panel's own 900ms so the two movements overlap — running them
 * back to back reads as two separate animations.
 */
const CONTENT_LEAD = 260;

/** Gap between one piece of the menu arriving and the next. */
const STAGGER = 95;

/**
 * Tailwind v4 puts `translate-y-*` on the `translate` property, not on
 * `transform` — a transition that lists `transform` animates nothing and the
 * piece snaps into place. Name the real property.
 */
const MOVE = "transition-[opacity,translate]";

/**
 * Menu (Figma 143:9177) — a light full-screen sheet: the five destinations set
 * in the display face at 64px, the pixel avatar on the right, and the contact
 * strip along the bottom.
 *
 * Items rest in `faint` grey; the current route (and whatever is hovered) gets
 * the navy block that hugs its text, exactly as "About hyy" shows in the file.
 *
 * It fades in as it slides up over the page, then its contents rise into place
 * one after the other. Closing is quicker than opening and drops the stagger —
 * waiting on a dismissal feels slow in a way that waiting on an entrance does
 * not.
 */
export function MenuOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const reveal = (index: number) => ({
    transitionDelay: open ? `${CONTENT_LEAD + index * STAGGER}ms` : "0ms",
  });
  const rise = [
    `${MOVE} ${EASE}`,
    open
      ? "translate-y-0 opacity-100 duration-[800ms]"
      : "translate-y-5 opacity-0 duration-[350ms]",
  ].join(" ");

  return (
    <div
      aria-hidden={!open}
      inert={!open}
      className={[
        // Slides up from below the fold. `inert` keeps the links out of the tab
        // order while it is parked there — it is off-screen, not hidden, so
        // `visibility` can't do that job without killing the transition.
        `fixed inset-0 z-50 bg-canvas transition-[translate,opacity] ${EASE}`,
        open
          ? "translate-y-0 opacity-100 duration-[1200ms]"
          : "translate-y-full opacity-0 duration-[700ms]",
      ].join(" ")}
    >
      {/* Pixel avatar — sized off its height so it keeps its ratio whatever the
          viewport is, unlike the fixed 1440×750 frame in Figma. */}
      <div
        className={`absolute top-[8.1333%] left-[60.7639%] hidden aspect-[357/536] h-[71.4667%] lg:block ${rise}`}
        style={reveal(2)}
      >
        <Image
          src="/assets/menu-avatar-pixel.png"
          alt=""
          width={736}
          height={1104}
          className="pointer-events-none size-full object-cover"
        />
      </div>

      <div className="absolute top-0 left-0 flex w-full items-start justify-between">
        <nav className="flex w-full max-w-[638px] flex-col items-start p-4">
          {navLinks.map((link, i) => {
            const active = link.ready && !link.href.includes("#") && pathname === link.href;
            const label = (
              <span className="font-display text-[clamp(2rem,4.444vw,4rem)] leading-none tracking-[-0.02em] whitespace-nowrap">
                {link.label}
              </span>
            );
            const box = `flex items-center px-2 py-1 transition-[opacity,translate,background-color,color] ${EASE} ${
              open
                ? "translate-y-0 opacity-100 duration-[800ms]"
                : "translate-y-5 opacity-0 duration-[350ms]"
            }`;

            if (!link.ready) {
              return (
                <span
                  key={link.label}
                  aria-disabled
                  className={`${box} text-faint`}
                  style={reveal(i)}
                >
                  {label}
                </span>
              );
            }

            return (
              <Link
                key={link.label}
                href={link.href}
                onClick={onClose}
                className={[
                  box,
                  active ? "bg-navy text-white" : "text-faint hover:bg-navy hover:text-white",
                ].join(" ")}
                style={reveal(i)}
              >
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center justify-center p-4">
          <button
            type="button"
            onClick={onClose}
            className={`font-sans text-[24px] leading-normal font-semibold text-graphite uppercase hover:text-navy ${rise}`}
            style={reveal(0)}
          >
            Close
          </button>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 flex w-full flex-wrap items-end justify-between gap-6 p-4">
        <div className={rise} style={reveal(4)}>
          <LocalTimeBadge />
        </div>

        <div className={`flex flex-col items-center gap-2 ${rise}`} style={reveal(5)}>
          <p className="font-mono text-[14.147px] leading-normal tracking-[0.2829px] whitespace-nowrap text-muted">
            Let’s talk
          </p>
          <a
            href={`mailto:${site.email}`}
            className="font-sans text-[16px] leading-normal font-semibold tracking-[0.32px] whitespace-nowrap text-strong underline decoration-solid [text-underline-position:from-font] hover:text-navy"
          >
            {site.email}
          </a>
        </div>

        <div className={rise} style={reveal(6)}>
          <SocialIcons gap="gap-3" />
        </div>
      </div>
    </div>
  );
}
