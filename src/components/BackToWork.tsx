"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * "Back to work" (Figma 209:21371) — a white tab with the dot, pinned to the
 * top right corner of the window on a project page, where the nav would be on
 * any other. It stays out of the way while the reader is reading on: it only
 * slides down into view when they scroll back up, once the write-up has come a
 * good way onto the screen, and slides back up out of it as soon as they
 * scroll down again, or up onto the hero.
 */

/** Scroll that has to build up in one direction before it counts as a turn. */
const TURN_PX = 6;

export function BackToWork() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const writeup = document.querySelector("[data-project-writeup]");
    if (!writeup) return;

    // Clamped, so a bounce past either end of the page isn't read as a turn.
    const scrolled = () =>
      Math.min(Math.max(window.scrollY, 0), document.documentElement.scrollHeight - window.innerHeight);
    let last = scrolled();
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = scrolled();
      const delta = y - last;
      if (Math.abs(delta) < TURN_PX) return;
      last = y;
      // Counted as in once it reaches the upper two thirds of the window.
      const past = writeup.getBoundingClientRect().top < window.innerHeight * 0.65;
      setShown(delta < 0 && past);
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

  return (
    // Figma draws it 38 in from the right and 32 down, at the write-up's top
    // corner. Left off a phone, where the pill nav at the foot leads back.
    <div className="pointer-events-none fixed top-[max(2.222cqw,16px)] right-[max(2.639cqw,16px)] z-30 max-md:hidden">
      <Link
        href="/work"
        tabIndex={shown ? undefined : -1}
        aria-hidden={!shown}
        className="flex items-center gap-[max(0.556cqw,8px)] bg-white px-[max(1.111cqw,16px)] py-[max(0.833cqw,12px)] font-text text-[max(1.111cqw,14px)] leading-none whitespace-nowrap text-strong uppercase shadow-[0_2px_16px_rgb(0_0_0/0.06)] transition-[translate,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-80"
        style={{
          translate: shown ? "0 0" : "0 calc(-100% - max(2.222cqw, 16px))",
          pointerEvents: shown ? "auto" : "none",
        }}
      >
        <span aria-hidden className="size-[max(0.347cqw,5px)] rounded-full bg-strong" />
        Back to work
      </Link>
    </div>
  );
}
