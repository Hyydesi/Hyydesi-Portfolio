"use client";

import Image from "next/image";
import { PHONE, useMouseStage } from "@/components/stage";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { workServices } from "@/data/projects";
import { BlockReveal } from "./BlockReveal";
import { useDragScroll } from "./useDragScroll";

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
 * The whole thing is laid out on a 168px left column — the design's 246,
 * narrowed so the work runs further across: wide enough still for the rail's
 * longest entry ("Personal Branding", to 165) with about 20 to spare — and the
 * rest for the work, from 184 in. Below `lg`
 * that folds — the rail becomes a row above the work, on a tablet of its
 * groups side by side with room for a finger on each choice, and only the
 * service row pins, under the nav's strip.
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
      <section className="border-b border-grey/30 px-4 pb-4 tab:px-6">
        <div className="flex items-center justify-between gap-8 tab:gap-4 lg:pl-[168px]">
          <h1 className="max-w-[400px] font-display text-[40px] leading-[44px] text-strong sm:text-[48px] sm:leading-[52px] tab:max-w-none tab:text-[max(56px,7.4vw)] tab:leading-none tab:whitespace-nowrap">
            <BlockReveal text="All success stories" play={intro} />
          </h1>
          <p className="font-text text-[48px] leading-[74px] text-navy sm:text-[80px]">
            ({count})
          </p>
        </div>
      </section>

      <div className="flex flex-col px-4 pt-4 tab:px-6 lg:flex-row">
        <aside
          className="mb-10 shrink-0 pt-6 tab:mb-0 tab:pt-1 lg:mb-0 lg:sticky lg:w-[168px] lg:self-start"
          style={{ top: RAIL_TOP - RAIL_PAD }}
        >
          <div className="flex flex-row flex-wrap gap-x-12 gap-y-6 text-[14px] uppercase max-md:flex-nowrap max-md:gap-3 tab:gap-x-[clamp(60px,calc(60px+(100vw-744px)*0.35),120px)] tab:gap-y-0 lg:flex-col lg:gap-10">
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
 * The service row, drawn as /info's section index (InfoSections): five tabs
 * across the column, 8 apart, white with faint lettering, the number at the
 * left and the name at the right. The page's own service is the tab filled in
 * graphite and sand, as /info fills the sections it has run through, and the
 * only one that isn't a link, since it is already where it points.
 *
 * Pinned to the top of the window (184:18309) the work scrolls under a plain
 * bar in the page's own ground with a hairline under it, the tabs as wide as
 * at rest. Whether it is pinned is read off a marker just above it:
 * once that has gone off the top, the bar is sitting against it. Only `lg`
 * pins, so the stuck look is `lg:` only too.
 */
function ServiceBar({ service, pinned }: { service: string; pinned: boolean }) {
  const markerRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const stage = useMouseStage();
  // The tab just pressed, filled at once while its page is on its way.
  const [pressed, setPressed] = useState<string | null>(null);

  useEffect(() => {
    const marker = markerRef.current;
    if (!pinned || !marker) return;
    // Off the desktop frame it sticks under the wordmark's strip — 43 tall on
    // a phone, 64 on a tablet — so it counts as stuck from there rather than
    // from the window's top.
    const offset = window.matchMedia(PHONE).matches ? 43 : stage ? 0 : 64;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) setStuck(!entry.isIntersecting && entry.boundingClientRect.top < offset);
      },
      { rootMargin: `-${offset}px 0px 0px 0px` },
    );
    observer.observe(marker);
    return () => observer.disconnect();
  }, [pinned, stage]);

  const glass = pinned && stuck;
  const rowRef = useDragScroll();

  return (
    <>
      <div ref={markerRef} aria-hidden className="h-px -mb-px" />
      <div
        ref={rowRef}
        className={[
          "no-scrollbar z-10 flex items-center gap-2 overflow-x-auto border-b py-6 max-md:gap-4 lg:overflow-visible",
          "transition-[padding,background-color,border-color] duration-300",
          // On a phone it sticks under the strip behind the flat wordmark
          // (Nav's 43px), tighter, with a hairline under it while it rides there.
          pinned ? "lg:sticky lg:top-0 lg:pointer-coarse:top-[64px] tab:sticky tab:top-[64px] max-md:sticky max-md:top-[43px]" : "",
          // Out to the screen's edges, so its hairline runs the whole width.
          "max-md:-mx-4 max-md:px-4 tab:-mx-6 tab:px-6 tab:py-4",
          glass ? "max-md:py-3 max-md:!border-rule" : "",
          glass
            ? "border-transparent bg-canvas tab:border-rule lg:border-rule"
            : "border-transparent bg-canvas",
        ].join(" ")}
      >
        {workServices.map(({ label, href, ready }, i) => (
          <ServiceItem
            key={label}
            label={label}
            number={i + 1}
            href={href}
            ready={ready}
            on={label === (pressed ?? service)}
            onPress={() => setPressed(label)}
          />
        ))}
      </div>
    </>
  );
}

/** How long a pressed tab takes to fill, left to right. */
const SWEEP_MS = 550;

/**
 * The tab last pressed and when, kept across the move to its page (a module
 * survives a client-side navigation): the new page's row picks the sweep up
 * where the old one had got to, so it runs once, unbroken, over the change.
 */
let sweep: { label: string; at: number } | null = null;

function ServiceItem({
  label,
  number,
  href,
  ready,
  on,
  onPress,
}: {
  label: string;
  number: number;
  href: string;
  ready: boolean;
  on: boolean;
  onPress: () => void;
}) {
  // A tab arriving filled because it was just pressed carries on its sweep,
  // started that long ago; any other is simply filled or not.
  const [since] = useState(() => {
    if (!on || sweep?.label !== label) return null;
    // Left set for the page coming in, which picks it up the same way; it
    // simply lapses once the sweep would be over.
    const elapsed = performance.now() - sweep.at;
    return elapsed < SWEEP_MS ? elapsed : null;
  });
  const [sweeping, setSweeping] = useState(since !== null);

  const body = (
    <>
      <span className="w-[34px] max-md:hidden tab:w-6">[{number}]</span>
      <span>{label}</span>
    </>
  );
  // As /info's index on a phone: just the names, this one in ink, no numbers
  // and no block. From `md` the tab is white with faint lettering, and the
  // graphite and sand of the chosen one is a copy laid over it, uncovered
  // from the left (clip-path) when it is chosen and drawn back when not.
  const className = [
    "relative flex shrink-0 justify-between px-3 py-2 font-sans text-[14px] leading-[20px] font-bold whitespace-nowrap uppercase transition-colors duration-300 md:flex-1 md:bg-white",
    "max-md:px-0 max-md:py-2 max-md:text-[14px] max-md:leading-normal tab:py-3 tab:text-[13px]",
    on ? "text-strong md:text-faint" : "text-faint",
  ].join(" ");
  const fill = (
    <span
      aria-hidden
      className={`absolute inset-0 flex justify-between bg-graphite px-3 py-2 text-sand max-md:hidden tab:py-3 ${
        sweeping ? "tab-sweep" : "transition-[clip-path] duration-300 ease-in"
      }`}
      style={{
        clipPath: on ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
        ["--sweep-ms" as string]: `${SWEEP_MS}ms`,
        animationDelay: since ? `${-since}ms` : undefined,
      }}
      onAnimationEnd={() => setSweeping(false)}
    >
      {body}
    </span>
  );

  if (on) {
    return (
      <span aria-current="page" className={className}>
        {body}
        {fill}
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
    <Link
      href={href}
      onClick={(e) => {
        // A click that opens elsewhere (a new tab, a download) moves nothing here.
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        sweep = { label, at: performance.now() };
        setSweeping(true);
        onPress();
      }}
      className={`${className} hover:text-graphite`}
    >
      {body}
      {fill}
    </Link>
  );
}

/**
 * One labelled stack in the rail (Figma 218:21410). The chosen entry is the
 * only one set in the display face, which is what gives it both its weight
 * and its colour.
 *
 * On a tablet the label leads its choices on one line. On a phone the stack folds into a dropdown: the label over a white field
 * holding the choice, which opens onto the options under it.
 */
export function FilterGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled = [],
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
  /** Options listed but not yet to be chosen: greyed, and pressing does nothing. */
  disabled?: readonly T[];
}) {
  return (
    <>
      <FilterDropdown
        label={label}
        options={options}
        value={value}
        onChange={onChange}
        disabled={disabled}
      />
      <div className="flex flex-col gap-4 text-[12px] max-md:hidden tab:flex-row tab:gap-4 tab:text-[15px] lg:pointer-coarse:text-[14px]">
        <p className="font-text leading-none text-faint tab:flex tab:h-11 tab:shrink-0 tab:items-center">{label}</p>
        <div className="flex flex-row flex-wrap gap-4 tab:-mx-2 tab:gap-0 lg:flex-col">
          {options.map((option) => {
            const on = option === value;
            const off = disabled.includes(option);
            return (
              <button
                key={option}
                type="button"
                aria-pressed={on}
                disabled={off}
                onClick={() => onChange(option)}
                className={[
                  "text-left uppercase transition-colors tab:flex tab:h-11 tab:items-center tab:px-2 lg:pointer-coarse:-my-2 lg:pointer-coarse:py-2",
                  on
                    ? "font-display leading-[18px] text-navy"
                    : off
                      ? "cursor-default font-text leading-none text-faint"
                      : "font-text leading-none text-strong hover:text-navy",
                ].join(" ")}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

/** The sheet's slide, up and down. */
const SHEET_MS = 280;

/**
 * FilterGroup on a phone: the label over a white field holding the choice.
 * Tapped, a bottom sheet slides up over a dimmed page with the options, the
 * chosen one in navy with a dot; a choice, a tap on the page, or Escape
 * slides it away.
 */
function FilterDropdown<T extends string>({
  label,
  options,
  value,
  onChange,
  disabled,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (next: T) => void;
  disabled: readonly T[];
}) {
  // "in" mounts the sheet below the screen, "open" slides it up, "out" back down.
  const [phase, setPhase] = useState<"closed" | "in" | "open" | "out">(
    "closed",
  );
  const shown = phase === "open";

  useEffect(() => {
    if (phase === "in") {
      const id = requestAnimationFrame(() =>
        requestAnimationFrame(() => setPhase("open")),
      );
      return () => cancelAnimationFrame(id);
    }
    if (phase === "out") {
      const id = window.setTimeout(() => setPhase("closed"), SHEET_MS);
      return () => window.clearTimeout(id);
    }
    if (phase === "open") {
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") setPhase("out");
      };
      document.addEventListener("keydown", onKey);
      return () => document.removeEventListener("keydown", onKey);
    }
  }, [phase]);

  const close = () => setPhase((was) => (was === "closed" ? was : "out"));

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2 md:hidden">
      <p className="font-text leading-none text-faint">{label}</p>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={phase !== "closed"}
        onClick={() => setPhase("in")}
        className="flex h-11 items-center justify-between gap-2 bg-white px-3 text-left"
      >
        <span className="truncate font-display leading-none text-navy uppercase">
          {value}
        </span>
        <span aria-hidden className="relative block h-[6px] w-[10px] shrink-0">
          <Image src="/assets/chevron-down.svg" alt="" fill sizes="10px" />
        </span>
      </button>

      {phase !== "closed"
        ? createPortal(
            <div
              role="dialog"
              aria-modal
              aria-label={label}
              className="fixed inset-0 z-50 md:hidden"
            >
              <div
                aria-hidden
                onClick={close}
                className="absolute inset-0 bg-black/40"
                style={{
                  opacity: shown ? 1 : 0,
                  transition: `opacity ${SHEET_MS}ms ease`,
                }}
              />
              <div
                className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white px-4 pt-3 pb-[max(24px,env(safe-area-inset-bottom))]"
                style={{
                  transform: shown ? "translateY(0)" : "translateY(100%)",
                  transition: `transform ${SHEET_MS}ms ${shown ? "cubic-bezier(0.22, 1, 0.36, 1)" : "cubic-bezier(0.4, 0, 1, 1)"}`,
                }}
              >
                {/* The grabber, and the group's name. */}
                <span
                  aria-hidden
                  className="mx-auto block h-1 w-10 rounded-full bg-rule"
                />
                <p className="mt-5 mb-2 font-text text-[14px] leading-none text-faint uppercase">
                  {label}
                </p>
                <ul className="flex flex-col">
                  {options.map((option) => {
                    const on = option === value;
                    const off = disabled.includes(option);
                    return (
                      <li
                        key={option}
                        className="border-b border-canvas last:border-b-0"
                      >
                        <button
                          type="button"
                          aria-pressed={on}
                          disabled={off}
                          onClick={() => {
                            onChange(option);
                            close();
                          }}
                          className={`flex h-14 w-full items-center justify-between text-left text-[16px] uppercase ${
                            on
                              ? "font-display text-navy"
                              : off
                                ? "font-text text-faint"
                                : "font-text text-strong"
                          }`}
                        >
                          {option}
                          {on ? (
                            <span
                              aria-hidden
                              className="size-2 rounded-full bg-navy"
                            />
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
