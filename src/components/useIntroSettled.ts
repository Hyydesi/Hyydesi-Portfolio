"use client";

import { useEffect, useState } from "react";

/**
 * Whether a page is clear to start its own entrance: neither the first-visit
 * intro (LoadingScreen) nor a hand-over between pages (PageTransition,
 * GrowLayer, SlideLayer) is covering it, and the web fonts are in, so
 * anything measured off rendered text measures the real thing.
 *
 * The intro decides whether to play from an effect of its own, so this gives
 * that a couple of frames to happen before reading the flag it sets on
 * <html> — and if the flag is up, waits for it to come down, which is the
 * moment the intro starts handing over.
 */
export function useIntroSettled() {
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    let cancelled = false;
    let observer: MutationObserver | undefined;

    const ready = () => {
      document.fonts.ready.then(() => {
        if (!cancelled) setSettled(true);
      });
    };

    const covered = () =>
      root.dataset.intro === "playing" ||
      root.dataset.pageTransition === "playing" ||
      root.dataset.grow === "playing" ||
      root.dataset.slide === "playing";

    const check = () => {
      if (!covered()) {
        ready();
        return;
      }
      observer = new MutationObserver(() => {
        if (covered()) return;
        observer?.disconnect();
        ready();
      });
      observer.observe(root, {
        attributes: true,
        attributeFilter: ["data-intro", "data-page-transition", "data-grow", "data-slide"],
      });
    };

    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(check);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, []);

  return settled;
}
