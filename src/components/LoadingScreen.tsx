"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CreatedToCreate } from "@/components/CreatedToCreate";
import { RoleCycle } from "@/components/RoleCycle";
import { TypeOn, typedBy } from "@/components/TypeOn";
import { introScale, timeline } from "@/data/lettering";
import { loadingRoles, site } from "@/data/site";

/** Beat between the last stroke landing and the page starting to rise. */
const HOLD = 0.45;
/**
 * How long the page takes to rise over the intro — `--intro-rise-duration` in
 * globals.css, which both halves of the hand-over run on — plus a frame or two
 * for it to land before this unmounts.
 */
const RISE_MS = 1100 + 100;

/** The byline types on as the lettering starts to write. */
const BYLINE_AT = 250;
const BYLINE_STEP = 45;
const SLASH_AT = typedBy(site.name, BYLINE_AT, BYLINE_STEP) + 60;
const NICK_AT = SLASH_AT + 120;

/**
 * Loading (Figma 273:29198 → 273:29242) — the lettering writes itself while a
 * counter runs to 100, and the page then rises up over it from the bottom.
 *
 * Either side, the byline and the role type themselves on as the lettering
 * starts; the role then swaps through the others and back.
 *
 * The hand-over is two movements on one curve: the page slides up from a
 * whole screen down (`.intro-rise`), and this screen's bottom edge is drawn up
 * at the same rate, so the page's top edge and this screen's bottom are always
 * the same line and the page reads as a sheet laid over it.
 *
 * Figma draws the 1440 frame only, where the byline sits beside the lettering
 * at mid-height. Below `lg` there is no room alongside, so it moves to the top
 * and the role drops out entirely.
 *
 * It plays on every full page load — a first visit and a refresh alike — and
 * never on a move from one page to another, which keeps the layout, and this
 * with it, mounted. It is rendered up from the server rather than switched on
 * once the page's script has run, so the first thing painted is this screen and
 * not a glimpse of the page it is about to cover.
 */
export function LoadingScreen() {
  const { total } = timeline();
  const duration = total + HOLD;

  const [phase, setPhase] = useState<"playing" | "leaving" | "done">("playing");
  const [progress, setProgress] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // The write-on collapses to nothing under reduced motion, so don't sit
      // on a finished screen — show it briefly and move on.
      setProgress(100);
      const id = window.setTimeout(() => setPhase("leaving"), 600);
      return () => window.clearTimeout(id);
    }

    document.body.style.overflow = "hidden";

    // The strokes are CSS animations and have been drawing since the screen was
    // first painted, which is before this script ran. Count from when they
    // actually started, so the counter reaches 100 as the last one lands rather
    // than however long hydration took after it.
    const started = (rootRef.current?.getAnimations({ subtree: true }) ?? [])
      .map((animation) => animation.startTime)
      .filter((time): time is number => typeof time === "number");
    const startedAt = started.length ? Math.min(...started) : performance.now();

    let frame = 0;
    const tick = (now: number) => {
      const t = (now - startedAt) / 1000;
      setProgress(Math.min(100, Math.round((t / total) * 100)));
      if (t < duration) frame = requestAnimationFrame(tick);
      else setPhase("leaving");
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [total, duration]);

  /**
   * A refresh starts from the top. Left to itself the browser puts the reader
   * back where they were — halfway down the home sequence, say — and the page
   * would rise in on some middle act instead of on Home. Taken over before
   * the browser gets to it, and done again as the page rises in case it got
   * there first. A link to an anchor keeps its anchor.
   */
  useLayoutEffect(() => {
    if (phase === "done" || window.location.hash) return;
    if (phase === "playing") window.history.scrollRestoration = "manual";
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [phase]);

  /**
   * Holds the page a screen down while the intro is up, and sends it up the
   * moment the hand-over starts. Set before paint, so the page and this
   * screen's edge set off on the same frame.
   */
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (phase === "done") delete root.dataset.intro;
    else root.dataset.intro = phase === "playing" ? "playing" : "rising";
    return () => {
      delete root.dataset.intro;
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "leaving") return;
    document.body.style.overflow = "";
    const id = window.setTimeout(() => setPhase("done"), RISE_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  if (phase === "done") return null;

  const leaving = phase === "leaving";

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label={`Loading, ${progress} percent`}
      data-typing
      className={`fixed inset-0 z-[60] bg-canvas [transition:clip-path_var(--intro-rise-duration)_var(--intro-rise-ease)] ${
        leaving ? "pointer-events-none" : ""
      }`}
      style={{ clipPath: leaving ? "inset(0 0 100% 0)" : "inset(0 0 0% 0)" }}
    >
      <p className="absolute top-6 left-4 flex items-center gap-4 font-sans text-[24px] leading-normal font-medium whitespace-nowrap lg:top-[48%] lg:left-[11.25%]">
        <span className="text-strong">
          <TypeOn text={site.name} at={BYLINE_AT} step={BYLINE_STEP} />
        </span>
        <span className="text-faint">
          <TypeOn text="/" at={SLASH_AT} step={BYLINE_STEP} />
        </span>
        <span className="text-faint">
          <TypeOn text="dế" at={NICK_AT} step={BYLINE_STEP} />
        </span>
      </p>

      {/* Placed by its left edge (Figma x 1050), so each role is typed out
          to the right from the same spot rather than growing back into the
          lettering. */}
      <p className="absolute top-[48%] left-[72.917%] hidden font-sans text-[24px] leading-normal whitespace-nowrap text-strong lg:block">
        <RoleCycle words={loadingRoles} delay={BYLINE_AT} />
      </p>

      {/* The same 1440/750 stage the rest of the site places the lettering
          on. Below `lg` the lettering just centres itself in the viewport.
          `translate-none` at `lg` is load bearing: any translate other than
          `none` makes this a containing block, and the slot would then
          resolve its percentages against a zero-height box instead of the
          stage. */}
      <div className="absolute inset-x-0 top-0 aspect-[1440/750] w-full">
        <div className="fixed top-[27.6%] left-1/2 h-[40.9%] w-[28.3%] min-w-[260px] -translate-x-1/2 lg:static lg:h-auto lg:w-auto lg:min-w-0 lg:translate-none">
          <div className="lettering-slot origin-center" style={{ scale: introScale }}>
            <CreatedToCreate id="lettering-loading" />
          </div>
        </div>
      </div>

      <div className="absolute top-[77.2%] left-1/2 flex -translate-x-1/2 flex-col items-center gap-3">
        <p className="text-center font-sans text-[48px] leading-normal font-medium text-navy tabular-nums">
          {progress}
        </p>
        <p className="font-mono text-[16px] leading-normal tracking-[0.32px] whitespace-nowrap text-muted">
          Take me a while..
        </p>
      </div>
    </div>
  );
}
