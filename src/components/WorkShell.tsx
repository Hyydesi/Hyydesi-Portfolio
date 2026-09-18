"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { workServices } from "@/data/projects";
import { BlockReveal } from "./BlockReveal";

/**
 * The frame every work page is drawn in (Figma 183:14436 / 218:21395): the
 * headline with the count beside it, the service row across the top, the
 * left-hand rail of filters, and the service's own body under them.
 *
 * Every work page is the same frame — only the rail's groups and what is in
 * the body change — so the pinning lives here once. As the page moves the
 * nav fades back to its wordmark (see Nav's `tuckOnScroll`) and two things
 * stay put: the service row takes the nav's place at the top of the window,
 * and the rail settles at 173, below the wordmark, where the scroll frame
 * (184:18287) rests it.
 *
 * The whole thing is laid out on the design's 1440 grid: a 246px left column
 * (the rail sits in its first 149px) and the rest for the work. Below `lg`
 * that folds — the rail becomes a wrapped row above the work and nothing
 * pins, because the nav is a different shape down there and a bar pinned at
 * 76px would land across the wordmark.
 */

/** Where the rail comes to rest (184:18289). The service row rests at the top. */
const RAIL_TOP = 173;

/**
 * At rest the rail's first label sits level with the pill, 24px below the
 * divider; pinned, it sits at 173 with nothing above it. The 24 is therefore
 * the rail's own padding and the pin is set that much higher, which is the
 * only way one box can be right in both places.
 */
const RAIL_PAD = 24;

export function WorkShell({
  service,
  count,
  intro = null,
  pinServices = true,
  rail,
  children,
}: {
  /** Which service's page this is — it reads as the navy pill in the row. */
  service: string;
  /** What survives the rail's filters, for the figure beside the headline. */
  count: number;
  /** The headline's block reveal: `null` for none, `false` waiting, `true` to play. */
  intro?: boolean | null;
  /**
   * Whether the service row stays pinned under the nav as the page scrolls.
   * Off, it sits at the top of the column and scrolls away with the rest.
   */
  pinServices?: boolean;
  /** The rail's filter groups, top to bottom. */
  rail: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <section className="border-b border-grey/30 px-4 pb-4">
        <div className="flex items-center justify-between gap-8 lg:pl-[246px]">
          <h1 className="max-w-[539px] font-display text-[40px] leading-[44px] text-strong sm:text-[60px] sm:leading-[66px]">
            <BlockReveal text="All success stories" play={intro} />
          </h1>
          <p className="font-text text-[48px] leading-[74px] text-navy sm:text-[80px]">
            ({count})
          </p>
        </div>
      </section>

      <div className="flex flex-col px-4 pt-4 lg:flex-row">
        <aside
          className="mb-10 shrink-0 pt-6 lg:mb-0 lg:sticky lg:w-[246px] lg:self-start"
          style={{ top: RAIL_TOP - RAIL_PAD }}
        >
          <div className="flex flex-row flex-wrap gap-x-12 gap-y-6 text-[14px] uppercase lg:flex-col lg:gap-10">
            {rail}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <ServiceBar service={service} pinned={pinServices} />
          {children}
        </div>
      </div>
    </>
  );
}

/**
 * The service row (Figma 218:21417). Five 8px dots and their labels spread
 * across the column, the page's own service wearing the navy pill — which is
 * the only one whose dot turns white, and the only one that isn't a link,
 * since it is already where it points.
 *
 * Pinned to the top of the window it changes state (184:18309): the work
 * scrolls under a sheet of frosted glass — a 20px blur behind the canvas at
 * 40%, a white hairline under it — the labels draw 40px in from its ends,
 * and the pill steps down to 14px with a 5px dot. Whether it is pinned is read
 * off a marker just above it: once that has gone off the top, the bar is
 * sitting against it. Only `lg` pins, so the stuck look is `lg:` only too.
 */
function ServiceBar({ service, pinned }: { service: string; pinned: boolean }) {
  const markerRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const marker = markerRef.current;
    if (!pinned || !marker) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setStuck(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(marker);
    return () => observer.disconnect();
  }, [pinned]);

  const glass = pinned && stuck;

  return (
    <>
      <div ref={markerRef} aria-hidden className="h-px -mb-px" />
      <div
        className={[
          "no-scrollbar z-10 flex items-center gap-8 overflow-x-auto border-b py-6 lg:justify-between lg:gap-0 lg:overflow-visible",
          "transition-[padding,background-color,border-color,backdrop-filter] duration-300",
          pinned ? "lg:sticky lg:top-0" : "",
          glass
            ? "border-transparent bg-canvas lg:border-white/50 lg:bg-canvas/40 lg:px-10 lg:backdrop-blur-[20px]"
            : "border-transparent bg-canvas",
        ].join(" ")}
      >
        {workServices.map(({ label, href, ready }) => (
          <ServiceItem
            key={label}
            label={label}
            href={href}
            ready={ready}
            on={label === service}
            compact={glass}
          />
        ))}
      </div>
    </>
  );
}

function ServiceItem({
  label,
  href,
  ready,
  on,
  compact,
}: {
  label: string;
  href: string;
  ready: boolean;
  on: boolean;
  /** The stuck bar's smaller pill (184:18310). */
  compact: boolean;
}) {
  const body = (
    <>
      <span
        aria-hidden
        className={[
          "shrink-0 rounded-full transition-[width,height] duration-300",
          on ? "bg-white" : "bg-sand",
          on && compact ? "size-[5px]" : "size-[8px]",
        ].join(" ")}
      />
      {label}
    </>
  );
  const className = [
    "flex shrink-0 items-center gap-2 font-text leading-none uppercase whitespace-nowrap transition-[color,font-size] duration-300",
    on ? "bg-navy px-4 py-1 text-white" : "text-strong",
    on && compact ? "text-[14px]" : "text-[16px]",
  ].join(" ");

  if (on) {
    return (
      <span aria-current="page" className={className}>
        {body}
      </span>
    );
  }
  if (!ready) {
    return (
      <span aria-disabled className={`${className} cursor-default`}>
        {body}
      </span>
    );
  }
  return (
    <Link href={href} className={`${className} hover:text-navy`}>
      {body}
    </Link>
  );
}

/**
 * One labelled stack in the rail (Figma 218:21410). The chosen entry is the
 * only one set in the display face, which is what gives it both its weight
 * and its colour.
 */
export function FilterGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="font-text leading-none text-faint">{label}</p>
      <div className="flex flex-row flex-wrap gap-4 lg:flex-col">
        {options.map((option) => {
          const on = option === value;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(option)}
              className={[
                "text-left uppercase transition-colors",
                on
                  ? "font-display leading-[18px] text-navy"
                  : "font-text leading-none text-strong hover:text-navy",
              ].join(" ")}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
