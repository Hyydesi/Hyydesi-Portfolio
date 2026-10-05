"use client";

import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { type Grow, onGrow } from "./growStore";
import { HERO_SCALE } from "./HeroParallax";
import { HERO_FRAMES, HeroArt } from "./ProjectHero";

/**
 * A plate growing into its project page — out of Home (PlateOpener starts it)
 * or out of the foot of the project before it (NextProject).
 *
 * The art is drawn the way the page draws it — photograph and device as
 * separate layers — and every part of it runs from where the plate has it to
 * where the page has it, on one clock: the box out to the window's edges, the
 * picture layer from the plate's parallax framing to the page's scale, the
 * photograph's box to the page's height, the device to the page's size and
 * place, and the plate's dimming handing over to the page's. Nothing is
 * crossfaded on the way, so the device can't come apart from its background;
 * by the end the layer is the page's hero, pixel for pixel.
 *
 * The route changes the moment it lands. The layer stays over the new page
 * until that page's own hero has decoded, then clears, and while it is up
 * `data-grow="playing"` holds the page's entrance back — see `useIntroSettled`.
 */

const GROW_MS = 1100;
const GROW_EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
/** Lifting the finished layer off a page that shows the same thing underneath. */
const HANDOFF_MS = 250;

export function GrowLayer() {
  const router = useRouter();
  const pathname = usePathname();
  const [grow, setGrow] = useState<Grow | null>(null);
  const [leaving, setLeaving] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);

  useEffect(
    () =>
      onGrow((next) => {
        setLeaving(false);
        setGrow(next);
      }),
    [],
  );

  useEffect(() => {
    const root = document.documentElement;
    if (grow) root.dataset.grow = "playing";
    else delete root.dataset.grow;
  }, [grow]);

  // The growth itself. The page is held still for it — by refusing the wheel
  // rather than hiding the scrollbar, which would shift everything sideways.
  useEffect(() => {
    const box = boxRef.current;
    const layer = layerRef.current;
    const shade = shadeRef.current;
    if (!grow || !box || !layer || !shade) return;

    const { rect, story } = grow;
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timing: KeyframeAnimationOptions = {
      duration: reduced ? 0 : GROW_MS,
      easing: GROW_EASE,
      fill: "forwards",
    };
    const { plate, page } = HERO_FRAMES;

    const hold = (event: Event) => event.preventDefault();
    const active = { passive: false } as AddEventListenerOptions;
    window.addEventListener("wheel", hold, active);
    window.addEventListener("touchmove", hold, active);

    const growBox = box.animate(
      [
        {
          top: `${rect.top}px`,
          left: `${rect.left}px`,
          width: `${rect.width}px`,
          height: `${rect.height}px`,
          borderRadius: grow.radius ?? "0px",
        },
        {
          top: "0px",
          left: "0px",
          width: `${width}px`,
          height: `${height}px`,
          borderRadius: "0px",
        },
      ],
      timing,
    );
    layer.animate(
      [
        {
          top: `${grow.layer.top * 100}%`,
          height: `${grow.layer.height * 100}%`,
          transform: "scale(1)",
        },
        { top: "0%", height: "100%", transform: `scale(${HERO_SCALE})` },
      ],
      timing,
    );
    shade.animate([{ opacity: grow.shade ?? 1 }, { opacity: 0 }], timing);
    layer
      .querySelector<HTMLElement>("[data-art-shade]")
      ?.animate([{ opacity: 0 }, { opacity: 1 }], timing);

    if (story.detail.backdrop && story.detail.mockup) {
      layer
        .querySelector<HTMLElement>("[data-art-backdrop]")
        ?.animate([{ height: `${plate.backdropH}%` }, { height: `${page.backdropH}%` }], timing);
      layer.querySelector<HTMLElement>("[data-art-mockup]")?.animate(
        [
          { left: `${plate.cx}%`, top: `${plate.cy}%`, width: `${plate.w}%` },
          { left: `${page.cx}%`, top: `${page.cy}%`, width: `${page.w}%` },
        ],
        timing,
      );
    }

    growBox.finished.then(() => router.push(`/work/${story.slug}`)).catch(() => {});

    return () => {
      window.removeEventListener("wheel", hold, active);
      window.removeEventListener("touchmove", hold, active);
    };
  }, [grow, router]);

  // Landed: once the page's hero pictures are decoded, lift the layer off.
  useEffect(() => {
    if (!grow || leaving || pathname !== `/work/${grow.story.slug}`) return;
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
  }, [grow, leaving, pathname]);

  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => setGrow(null), HANDOFF_MS);
    return () => window.clearTimeout(id);
  }, [leaving]);

  if (!grow) return null;

  return (
    <div
      ref={boxRef}
      aria-hidden
      className="pointer-events-none fixed z-[65] overflow-hidden bg-[#f8f7f2] transition-opacity ease-out"
      style={{
        top: grow.rect.top,
        left: grow.rect.left,
        width: grow.rect.width,
        height: grow.rect.height,
        borderRadius: grow.radius,
        opacity: leaving ? 0 : 1,
        transitionDuration: `${HANDOFF_MS}ms`,
      }}
    >
      <div
        ref={layerRef}
        className="absolute inset-x-0"
        style={{ top: `${grow.layer.top * 100}%`, height: `${grow.layer.height * 100}%` }}
      >
        {/* The plate's own flattened picture, already in cache, in case the
            layered art hasn't finished loading when the growth starts — asked
            for at the plate's size (HomeWorks), so it is the same file. */}
        <Image src={grow.story.hero} alt="" fill sizes="63vw" quality={90} className="object-cover" />
        <HeroArt story={grow.story} frame="plate" />
      </div>
      {/* The plate's dimming at a full count, handing over to the page's. */}
      <div ref={shadeRef} className="absolute inset-0 bg-black/20" style={{ opacity: grow.shade ?? 1 }} />
    </div>
  );
}
