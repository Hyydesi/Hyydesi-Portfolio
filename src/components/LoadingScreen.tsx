"use client";

import { useEffect, useRef, useState } from "react";
import { CreatedToCreate } from "@/components/CreatedToCreate";
import { introScale, timeline } from "@/data/lettering";
import { site } from "@/data/site";

const SEEN_KEY = "hyydesi:intro-seen";
/** Beat between the last stroke landing and the screen clearing. */
const HOLD = 0.45;

/**
 * Loading (Figma 156:13468) — the lettering writes itself while a counter runs
 * to 100, then hands over to the home page.
 *
 * The handover keeps the lettering and swaps everything around it: the
 * lettering settles from `introScale` to rest, the byline and counter fade,
 * the backdrop clears, and the home composition eases in underneath. Both
 * screens place the lettering from the same `--lettering-*` box on a 1440/750
 * stage anchored to the top of the viewport, so the copy handed over sits
 * exactly where the copy taking over already is.
 *
 * Figma draws the 1440 frame only, where the byline sits beside the lettering
 * at mid-height. Below `lg` there is no room alongside, so it moves to the top
 * and "Visual Narrator" drops out entirely.
 *
 * It plays once per browser session: on a repeat visit the counter and the
 * write-on would be theatre over a warm cache, and the visitor has already
 * seen it. `sessionStorage` can throw in a locked-down browser, so both the
 * read and the write are guarded — failing to remember just means it plays
 * again, which is harmless.
 */
export function LoadingScreen() {
  const { total } = timeline();
  const duration = total + HOLD;

  // Assume it has been seen, so a visitor who blocks storage never gets a
  // flash of the overlay before the effect decides.
  const [phase, setPhase] = useState<"idle" | "playing" | "leaving" | "done">("idle");
  const [progress, setProgress] = useState(0);
  const startedAt = useRef(0);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
    } catch {
      seen = false;
    }
    if (seen) {
      setPhase("done");
      return;
    }
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Not remembering is fine; it simply plays again next time.
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      // The write-on collapses to nothing under reduced motion, so don't sit
      // on a finished screen — show it briefly and move on.
      setPhase("playing");
      setProgress(100);
      const id = window.setTimeout(() => setPhase("leaving"), 600);
      return () => window.clearTimeout(id);
    }

    setPhase("playing");
    document.body.style.overflow = "hidden";
    startedAt.current = performance.now();

    let frame = 0;
    const tick = (now: number) => {
      const t = (now - startedAt.current) / 1000;
      setProgress(Math.min(100, Math.round((t / total) * 100)));
      if (t < duration) frame = requestAnimationFrame(tick);
      else setPhase("leaving");
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [total, duration]);

  /**
   * Holds the home page back while the intro is up, and releases it the moment
   * the handover starts so the two movements overlap. Set from an effect
   * rather than rendered, so the server-rendered page is the finished one and
   * a repeat visit needs nothing; the frame before this runs is behind the
   * intro's own backdrop.
   */
  useEffect(() => {
    const root = document.documentElement;
    if (phase === "playing") root.dataset.intro = "playing";
    else delete root.dataset.intro;
    return () => {
      delete root.dataset.intro;
    };
  }, [phase]);

  // The intro hands over rather than cutting, then unmounts once it is gone.
  useEffect(() => {
    if (phase !== "leaving") return;
    document.body.style.overflow = "";
    const id = window.setTimeout(() => setPhase("done"), 1400);
    return () => window.clearTimeout(id);
  }, [phase]);

  if (phase === "idle" || phase === "done") return null;

  const leaving = phase === "leaving";
  const chrome = leaving ? "opacity-0" : "opacity-100";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={`Loading, ${progress} percent`}
      className={[
        "fixed inset-0 z-[60] transition-[background-color,opacity] duration-[700ms] ease-[cubic-bezier(0.16,1,0.3,1)]",
        leaving ? "pointer-events-none bg-transparent opacity-0 delay-[450ms]" : "bg-canvas opacity-100",
      ].join(" ")}
    >
      <div className={`absolute top-6 left-4 flex items-center gap-4 font-sans text-[24px] leading-normal font-medium whitespace-nowrap transition-opacity duration-500 lg:top-[48%] lg:left-[11.25%] ${chrome}`}>
        <span className="text-strong">{site.name}</span>
        <span className="text-faint">/</span>
        <span className="text-faint">dế</span>
      </div>

      <p className={`absolute top-[48%] right-[15.28%] hidden font-sans text-[24px] leading-normal whitespace-nowrap text-strong transition-opacity duration-500 lg:block ${chrome}`}>
        Visual Narrator
      </p>

      {/* The same 1440/750 stage the hero uses, anchored the same way, so the
          slot inside it lands on the hero's copy exactly. Below `lg` the hero
          stacks in flow and there is nothing to line up with, so the lettering
          just centres itself in the viewport. `translate-none` at `lg` is load
          bearing: any translate other than `none` makes this a containing
          block, and the slot would then resolve its percentages against a
          zero-height box instead of the stage. */}
      <div className="absolute inset-x-0 top-0 aspect-[1440/750] w-full">
        <div className="fixed top-[27.6%] left-1/2 h-[40.9%] w-[28.3%] min-w-[260px] -translate-x-1/2 lg:static lg:h-auto lg:w-auto lg:min-w-0 lg:translate-none">
          <div
            className="lettering-slot origin-center transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ scale: leaving ? 1 : introScale }}
          >
            <CreatedToCreate id="lettering-loading" />
          </div>
        </div>
      </div>

      <div className={`absolute top-[77.2%] left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 transition-opacity duration-500 ${chrome}`}>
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
