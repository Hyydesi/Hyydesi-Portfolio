"use client";

import { useLayoutEffect } from "react";
import { arrivedBack } from "./BackLink";

/**
 * Home keeps its own place, so going back to it — the browser's back, or a
 * project's own way back (PageTransition's `history.go`) — puts the reader
 * where they left it rather than on the hero.
 *
 * The browser can't do this for us: it restores the scroll the moment the
 * back is pressed, while the project is still the page on screen, and clamps
 * it to that page's height, which is often far shorter than Home's pinned
 * track. So the place is noted as Home is scrolled, and put back once Home
 * itself has mounted again — only on a back or forward, never on a link to
 * Home, which still opens on the hero.
 */
const KEY = "home-scroll";

const read = () => {
  try {
    return Number(sessionStorage.getItem(KEY)) || 0;
  } catch {
    return 0;
  }
};
const write = (y: number) => {
  try {
    sessionStorage.setItem(KEY, String(Math.round(y)));
  } catch {}
};

export function useHomeScrollMemory() {
  useLayoutEffect(() => {
    const back = arrivedBack("/");
    const timers: number[] = [];
    let frame = 0;

    if (back) {
      const y = read();
      // Put back now, and again over the next moments in case anything (the
      // browser's own clamped restore, a late layout) moves it after.
      const go = () => {
        if (window.location.pathname === "/" && Math.abs(window.scrollY - y) > 2) {
          window.scrollTo({ top: y, behavior: "instant" });
        }
      };
      // The page scrolls smoothly (globals.css), which would run the reader
      // down the whole of Home on the way; for the put-back it jumps.
      const root = document.documentElement;
      root.style.scrollBehavior = "auto";
      go();
      frame = requestAnimationFrame(go);
      for (const ms of [60, 200, 450]) timers.push(window.setTimeout(go, ms));
      timers.push(
        window.setTimeout(() => {
          root.style.scrollBehavior = "";
        }, 600),
      );
    } else {
      write(0);
    }

    let pending = 0;
    const onScroll = () => {
      if (pending) return;
      pending = requestAnimationFrame(() => {
        pending = 0;
        // Leaving, the next page's scroll to its top lands after Home has
        // gone; that one isn't Home's place.
        if (window.location.pathname === "/") write(window.scrollY);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      cancelAnimationFrame(pending);
      timers.forEach(clearTimeout);
      document.documentElement.style.scrollBehavior = "";
    };
  }, []);
}
