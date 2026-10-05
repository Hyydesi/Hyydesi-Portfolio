"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import type { WorkStory } from "@/data/projects";
import { fluid, u } from "./CaseFrame";
import { startGrow } from "./growStore";
import { preloadHero } from "./PlateOpener";

/**
 * Figma 343:61012 — the foot of a project page: a ring, "Next project", its
 * name, and its plate.
 *
 * The page doesn't stop there. The block rides up until the window's bottom
 * edge cuts its plate in half, and holds there while a stretch of scroll runs
 * on under it; the ring (navy over a grey track) fills with that stretch.
 * Once it has closed, the plate is handed to
 * GrowLayer, which slides it up and grows it to fill the window, and the next
 * project opens on it — so reading on carries straight into the next one.
 * Clicking the plate does the same at once.
 *
 * A page come back to at its very bottom (the back button restores the
 * scroll) doesn't set off again: the ring has to have been seen open first.
 */

/** The scroll it takes to close the ring, past the block coming to rest. */
const RUNWAY = "90svh";
/** Where the ring counts as open again, so it can close on another pass. */
const ARM_BELOW = 0.9;
const RADIUS = u(50);
/** The plate's width; its height is this on its 421.716 × 284 proportions. */
const PLATE_W = `max(${fluid(421.716, 695.03)}, 260px)`;

export function NextProject({ next }: { next: WorkStory }) {
  const router = useRouter();
  const href = `/work/${next.slug}`;
  const runwayRef = useRef<HTMLElement>(null);
  const blockRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const arcRef = useRef<SVGCircleElement>(null);
  const plateRef = useRef<HTMLAnchorElement>(null);
  const openedRef = useRef(false);

  const open = () => {
    const plate = plateRef.current;
    if (!plate || openedRef.current) return;
    openedRef.current = true;
    arcRef.current?.style.setProperty("stroke-dashoffset", "0");
    const rect = plate.getBoundingClientRect();
    startGrow({
      story: next,
      rect: { top: rect.top, left: rect.left, width: rect.width, height: rect.height },
      layer: { top: 0, height: 1 },
      radius: getComputedStyle(plate).borderRadius,
      shade: 0,
    });
  };

  useEffect(() => {
    const runway = runwayRef.current;
    const block = blockRef.current;
    const spacer = spacerRef.current;
    if (!runway || !block || !spacer) return;

    // Held with its bottom — the plate's middle, see below — on the window's.
    const pin = () => block.style.setProperty("--block-h", `${block.offsetHeight}px`);
    const sized = new ResizeObserver(pin);
    sized.observe(block);

    let armed = false;
    let frame = 0;
    const update = () => {
      frame = 0;
      if (openedRef.current) return;
      // From the moment it is held (the section's bottom a runway below the
      // window's) to the page's end (the two level).
      const travel = spacer.offsetHeight;
      const passed = window.innerHeight + travel - runway.getBoundingClientRect().bottom;
      const progress = travel > 0 ? Math.min(1, Math.max(0, passed / travel)) : 0;
      arcRef.current?.style.setProperty("stroke-dashoffset", String(1 - progress));
      if (progress < ARM_BELOW) armed = true;
      // The last couple of pixels count as there: the page's bottom is a
      // fraction of a pixel short of it on some screens.
      else if (armed && passed >= travel - 2) open();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    // Warmed up as it comes near, so the growth and the page it opens on
    // draw from the cache.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        near.disconnect();
        router.prefetch(href);
        preloadHero(next);
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(runway);

    pin();
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect();
      near.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
    // `open` is left out of the list: it only reads refs and `next`.
  }, [href, next, router]);

  return (
    // `overflow-clip` trims the plate's lower half off the page's end without
    // making the section a scroller, which would stop the block sticking.
    <section ref={runwayRef} className="relative overflow-clip bg-canvas" style={{ paddingTop: u(136) }}>
      <div
        ref={blockRef}
        className="sticky flex flex-col items-center text-strong"
        style={{ top: "calc(100svh - var(--block-h, 100svh))" }}
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="-rotate-90"
          style={{ width: `max(${u(24)}, 20px)`, height: `max(${u(24)}, 20px)` }}
        >
          <circle cx="12" cy="12" r="10.6" fill="none" stroke="#d9d9d9" strokeWidth="2.775" />
          <circle
            ref={arcRef}
            cx="12"
            cy="12"
            r="10.6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.775"
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1}
            className="text-navy"
          />
        </svg>
        <p
          className="font-text uppercase"
          style={{ marginTop: u(17), fontSize: `max(${fluid(20, 32)}, 14px)`, lineHeight: 1.2 }}
        >
          Next project
        </p>
        <p
          className="font-display"
          style={{ marginTop: u(17), fontSize: `max(${fluid(40, 64)}, 28px)`, lineHeight: 1.25 }}
        >
          {next.name}
        </p>
        <Link
          ref={plateRef}
          href={href}
          aria-label={`Next project: ${next.name}`}
          onClick={(event) => {
            // A new tab or window goes the ordinary way.
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            open();
          }}
          className="group relative block overflow-hidden bg-[#f8f7f2]"
          style={{
            marginTop: u(24),
            // Only its top half counts towards the block, so that is all of it
            // the window shows while the block is held.
            marginBottom: `calc(${PLATE_W} * -142 / 421.716)`,
            width: PLATE_W,
            aspectRatio: "421.716 / 284",
            borderRadius: RADIUS,
          }}
        >
          <Image
            src={next.hero}
            alt=""
            fill
            sizes="(min-width: 1440px) 30vw, 420px"
            quality={90}
            className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
          />
        </Link>
      </div>
      {/* The runway: in the content box, as a sticky block won't ride into padding. */}
      <div ref={spacerRef} aria-hidden style={{ height: RUNWAY }} />
    </section>
  );
}
