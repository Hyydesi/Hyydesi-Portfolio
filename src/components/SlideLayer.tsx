"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { HERO_SCALE } from "./HeroParallax";
import { ProjectFoot, ProjectStrip, ProjectTopBar, ScrollPrompt, TITLE_CLASS } from "./ProjectChrome";
import { HeroArt } from "./ProjectHero";
import { onSlide, type Slide } from "./slideStore";

/**
 * One project page handing over to another from its hero (ProjectSwitch starts
 * it), in place of the navy sheet every other page change uses.
 *
 * The next project's hero — drawn exactly as its page draws it at the top —
 * slides in across the window from the side it sits on in the strip, while
 * the current hero is pushed a little the other way underneath it. The strip
 * of thumbnails and the "(Scroll to explore)" prompt don't travel: the layer
 * draws them still, over the picture, where the page draws them — with the
 * outline already on the next project — and hides the page's own. The route
 * changes once it has landed; the layer stays over the new page until that
 * page's hero has decoded, then clears, and while it is up
 * `data-slide="playing"` holds the page's words back (see `useIntroSettled`),
 * so they come in on the new picture rather than under the layer — all but
 * the strip and the prompt, which the new page shows without an entrance.
 */

const SLIDE_MS = 1000;
const SLIDE_EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
/** How far the outgoing hero is pushed, as a share of the window. */
const PUSH = 0.3;
/** Lifting the finished layer off a page that shows the same thing underneath. */
const HANDOFF_MS = 250;

export function SlideLayer() {
  const router = useRouter();
  const pathname = usePathname();
  const [slide, setSlide] = useState<Slide | null>(null);
  const [leaving, setLeaving] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      onSlide((next) => {
        setLeaving(false);
        setSlide(next);
      }),
    [],
  );

  useEffect(() => {
    const root = document.documentElement;
    if (slide) root.dataset.slide = "playing";
    else delete root.dataset.slide;
  }, [slide]);

  // The slide itself, with the page held still for it.
  useEffect(() => {
    const box = boxRef.current;
    if (!slide || !box) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timing: KeyframeAnimationOptions = {
      duration: reduced ? 0 : SLIDE_MS,
      easing: SLIDE_EASE,
      fill: "forwards",
    };
    const { direction, story } = slide;

    const hold = (event: Event) => event.preventDefault();
    const active = { passive: false } as AddEventListenerOptions;
    window.addEventListener("wheel", hold, active);
    window.addEventListener("touchmove", hold, active);

    // The outgoing hero. It is the containing block of its own fixed words
    // once it carries a transform, and it sits at the top of the window, so
    // they stay where they were and go with it.
    // The strip and the prompt are taken over by the layer's still copies.
    for (const kept of document.querySelectorAll<HTMLElement>("main [data-slide-keep]")) {
      kept.style.visibility = "hidden";
    }
    const outgoing = document.querySelector<HTMLElement>("main [data-project-top]");
    outgoing?.animate(
      [{ transform: "translateX(0)" }, { transform: `translateX(${-direction * PUSH * 100}%)` }],
      timing,
    );
    const incoming = box.animate(
      [{ transform: `translateX(${direction * 100}%)` }, { transform: "translateX(0)" }],
      timing,
    );

    incoming.finished.then(() => router.push(`/work/${story.slug}`)).catch(() => {});

    return () => {
      window.removeEventListener("wheel", hold, active);
      window.removeEventListener("touchmove", hold, active);
    };
  }, [slide, router]);

  // Landed: once the page's hero pictures are decoded, lift the layer off.
  useEffect(() => {
    if (!slide || leaving || pathname !== `/work/${slide.story.slug}`) return;
    let cancelled = false;
    const settle = async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const pictures = [...document.querySelectorAll<HTMLImageElement>("main [data-project-hero] img")];
      await Promise.all(pictures.map((img) => img.decode().catch(() => undefined)));
      if (!cancelled) setLeaving(true);
    };
    settle();
    return () => {
      cancelled = true;
    };
  }, [slide, leaving, pathname]);

  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => setSlide(null), HANDOFF_MS);
    return () => window.clearTimeout(id);
  }, [leaving]);

  if (!slide) return null;

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[65] text-white transition-opacity ease-out [container-type:inline-size]"
      style={{ opacity: leaving ? 0 : 1, transitionDuration: `${HANDOFF_MS}ms` }}
    >
      <div
        ref={boxRef}
        className="absolute inset-0 overflow-hidden bg-[#f8f7f2]"
        style={{ transform: `translateX(${slide.direction * 100}%)` }}
      >
        {/* The page's hero at the top of the page: HeroParallax's scale, no drift. */}
        <div className="absolute inset-0" style={{ transform: `scale(${HERO_SCALE})` }}>
          <HeroArt story={slide.story} frame="page" priority />
        </div>
      </div>

      {/* Still over the moving picture, laid out exactly as the page lays them
          out — the line over the name and the name are there, unseen, only to
          hold the bar's height. */}
      <ProjectTopBar>
        <div aria-hidden className="invisible flex flex-col">
          <p className="-mb-[max(0.694cqw,7px)] font-text text-[max(0.972cqw,12px)] leading-normal uppercase">Back to Home</p>
          <p className={TITLE_CLASS}>{slide.story.title}</p>
        </div>
        <div className="flex items-center gap-4">
          <ProjectStrip story={slide.story} still />
          <ScrollPrompt compact still />
        </div>
      </ProjectTopBar>
      <ProjectFoot>
        <span />
        <div className="shrink-0 max-md:hidden">
          <ScrollPrompt still />
        </div>
      </ProjectFoot>
    </div>
  );
}
