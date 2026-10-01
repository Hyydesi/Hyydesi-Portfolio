"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollRevealText } from "@/components/ScrollRevealText";
import { TypedLines } from "@/components/TypedLines";
import { HomeHero } from "@/components/sections/HomeHero";
import { HEAD_IN, WorksReveal } from "@/components/sections/WorksReveal";
import { about, aboutWords } from "@/data/site";

/**
 * Home, as one pinned sequence (Figma 283:29567 → 273:28925 → 164:12875).
 *
 * The stage holds still while the scrollbar runs down a tall empty track, and
 * everything on screen is driven from how far down that track we are:
 *
 *   1. the home page goes up the way a page does, at the reader's own pace,
 *      while the illustration shrinks up beside the left rail and stays
 *   2. the About copy follows the page up from below, rails typing either
 *      side of it
 *   3. a closed `[]` settles in the middle and opens out into the frame
 *      around the works
 *
 * Every layer is positioned as a percentage of the same 1440×750 stage the
 * hero and the loading screen use, and type is sized in `cqw`, so the whole
 * composition scales with the viewport instead of snapping at breakpoints.
 *
 * Below `lg` there is no stage to pin against — the hero stacks in flow there
 * — so the track collapses to the hero's own height, the pinned layers drop
 * out, and the same content stacks underneath instead.
 */

/**
 * The home page's climb, in `vh` of scrolling: a screen's height over a
 * screen of scroll, so it moves under the wheel exactly as a page would.
 */
const LIFT_VH = 100;
/**
 * The About copy comes up behind the page from the bottom edge, setting off
 * with it but at a calmer pace than the page's own, so it is read on the way
 * rather than scrolled past: the page runs ahead and clears, and the copy
 * arrives into the space it leaves.
 */
const ABOUT_VH = 0;
/**
 * How long the copy takes to cross the frame, from its top at the bottom edge
 * to its foot over the top. Its own height plus a screen over this is a
 * little over half the reader's scroll.
 */
const COPY_VH = 320;
/** Where the copy has cleared the top; everything after is timed from here. */
const COPY_END = ABOUT_VH + COPY_VH;

/**
 * Scroll length of the pinned sequence, in `vh` of scrolling. The stage is
 * pinned for all but the last viewport of the track, so the track is one
 * viewport longer than this.
 */
const SCROLL_VH = COPY_END + 744;
const TRACK_VH = SCROLL_VH + 100;

/** A phase, given in `vh` of scrolling, as a fraction of the sequence. */
const span = (from: number, to: number) => [from / SCROLL_VH, to / SCROLL_VH] as const;

const LIFT = span(0, LIFT_VH);
/**
 * The illustration's move up beside the left rail. It waits a beat, so the
 * page is seen to be scrolling before the picture answers, and lands as the
 * page's last row goes.
 */
const SETTLE = span(15, LIFT_VH);
const TEXT_RISE = span(ABOUT_VH, COPY_END);
/**
 * The rails come in once the page's left column has gone from under the left
 * one and its right column from under the right.
 */
const RAILS_IN = span(80, 120);
/**
 * The band under the nav comes up as the page starts under it — the bio sits
 * just below the nav at rest, and would otherwise be washed out the moment
 * the wheel moves — and goes as the copy clears the top.
 */
const VEIL_IN = span(0, 15);
const VEIL_OUT = span(COPY_END - 15, COPY_END);
/** As the copy clears the top, a closed `[]` settles in the middle… */
const BRACKETS_IN = span(COPY_END, COPY_END + 46);
/**
 * …and after a beat on it, becomes the frame around the works: the two halves
 * travel apart, grow, and turn to sand, with the cascade fanning in behind
 * them before they have finished.
 */
const WORKS_OPEN = span(COPY_END + 74, COPY_END + 172);
const WORKS_IN = span(COPY_END + 126, COPY_END + 241);
/** And then the run gives way to the first project at full size… */
const STORY_IN = span(COPY_END + 287, COPY_END + 394);
/** …and the column rides up through the rest of them, settling at the end. */
const COLUMN = span(COPY_END + 394, COPY_END + 723);

/**
 * The card growing into the first project is the one beat the reader is not
 * allowed to stop halfway through: caught mid-morph it is neither a card nor a
 * plate, and the heading is still under its mask. So on the way down the page
 * takes the wheel at the start of it and scrolls itself to the far side —
 * where the picture is whole and the heading is up — then hands back.
 *
 * It is done by driving the scroll rather than by freezing it: the sequence is
 * read from scroll position, so moving the page through the beat keeps every
 * layer and the scrollbar honest, and there is no jump when control returns.
 */
const LOCK_FROM = STORY_IN[0];
const LOCK_TO = COLUMN[0] + HEAD_IN * (COLUMN[1] - COLUMN[0]);
const LOCK_MS = 1200;
/** However badly a frame is missed, the page is never held longer than this. */
const LOCK_CEILING = 2500;

/**
 * The rails, as percentages of the 1440×750 frame (Figma 273:28925): out at
 * the two edges, with the illustration settled between the left one and the
 * copy.
 */
const RAIL_TOP = 20.267; //  y 152
const RAIL_LEFTS = [1.111, 86.042]; //  x 16 and 1239
const RAIL_WIDTH = 13.194; // 190 wide
/**
 * The first time the rails come up, each one starts low and rises into place
 * over this long while a mask cut to its resting box opens upward over it.
 * How far below it starts lives in the `rail-rise` keyframes in globals.css.
 */
const RISE_MS = 900;
const RISE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
/** Progress through `[a, b]`, clamped flat outside it. */
const at = (p: number, [a, b]: readonly [number, number]) => clamp01((p - a) / (b - a));

export function HomeNarrative() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    // Matches the `lg` breakpoint the pinned layers are gated on. Below it the
    // track is just the hero in flow, and reading scroll against it would run
    // the hero sideways on a phone.
    const stage = window.matchMedia("(min-width: 64rem)");

    // Someone who has asked for less movement is never taken for a ride: the
    // beat below stays scrubbed under their own hand.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    let frame = 0;
    let auto = 0;
    let armed = true;
    let last = 0;

    /** Nothing the reader does moves the page while it is moving itself. */
    const swallow = (event: Event) => event.preventDefault();
    const hold = (on: boolean) => {
      const fn = on ? window.addEventListener : window.removeEventListener;
      fn("wheel", swallow, { passive: false } as AddEventListenerOptions);
      fn("touchmove", swallow, { passive: false } as AddEventListenerOptions);
    };
    const release = () => {
      if (auto) cancelAnimationFrame(auto);
      auto = 0;
      hold(false);
    };

    const play = (from: number, to: number) => {
      const began = performance.now();
      hold(true);
      const step = (now: number) => {
        const k = Math.min(1, (now - began) / LOCK_MS);
        // The ceiling ends the hold by finishing the journey, not by dropping
        // it: a browser that throttles frames — a background tab, a page under
        // load — would otherwise abandon the reader in the very middle of the
        // beat this exists to carry them over.
        const over = now - began >= LOCK_CEILING;
        // Eased out, so it arrives rather than stops.
        window.scrollTo(0, over ? to : from + (to - from) * (1 - (1 - k) ** 3));
        auto = k < 1 && !over ? requestAnimationFrame(step) : 0;
        if (!auto) hold(false);
      };
      auto = requestAnimationFrame(step);
    };

    const measure = () => {
      const box = el.getBoundingClientRect();
      // The stage is pinned for all but the last viewport of the track, so
      // that remainder is the full range of the sequence.
      const span = box.height - window.innerHeight;
      return {
        top: box.top + window.scrollY,
        span,
        p: span <= 0 ? 0 : clamp01(-box.top / span),
      };
    };

    const read = () => {
      frame = 0;
      setP(stage.matches ? measure().p : 0);
    };

    /**
     * The crossing is looked for in the scroll event itself rather than in the
     * frame it schedules. A browser that is withholding frames — a background
     * tab, a page under load — would otherwise miss the moment entirely and
     * leave the reader in the middle of the beat, which is the one outcome
     * this is here to prevent.
     */
    const watch = () => {
      if (!stage.matches || still.matches || auto) return;
      // The intro holds the scroll itself while it plays. Reaching for the
      // wheel underneath it would only fight it.
      if (document.documentElement.dataset.intro === "playing") return;
      const { top, span, p: next } = measure();
      if (span <= 0) return;
      // Re-arm once the reader is clear of the beat again, so coming back down
      // to it a second time plays it a second time.
      if (next < LOCK_FROM - 0.01) armed = true;
      // Only a step that lands *inside* the beat is carried. Arriving beyond
      // it — a restored scroll position on reload, a jump from a link — means
      // there is nothing left to carry anyone over, and dragging them back to
      // the far edge would be worse than leaving them where they asked to be.
      if (armed && last < LOCK_FROM && next >= LOCK_FROM && next < LOCK_TO) {
        armed = false;
        play(top + next * span, top + LOCK_TO * span);
      }
      last = next;
    };

    const onScroll = () => {
      watch();
      if (!frame) frame = requestAnimationFrame(read);
    };
    /** Any key is a way out, including the ones that would have scrolled. */
    const onKey = () => release();

    read();
    last = stage.matches ? measure().p : 0;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("keydown", onKey);
    stage.addEventListener("change", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      release();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("keydown", onKey);
      stage.removeEventListener("change", onScroll);
    };
  }, []);

  const rise = at(p, TEXT_RISE);
  const travel = at(p, WORKS_OPEN);

  return (
    <>
      <div
        ref={trackRef}
        className="relative lg:h-[var(--track)]"
        style={{ ["--track" as string]: `${TRACK_VH}vh` }}
      >
        <div className="lg:sticky lg:top-0 lg:h-screen lg:overflow-hidden">
          {/* The home frame, filling the window rather than the stage. The
              illustration stays on through the About act and goes with the
              rails, when the works take the stage. */}
          <div className="lg:absolute lg:inset-0">
            <HomeHero lift={at(p, LIFT)} settle={at(p, SETTLE)} fade={1 - travel} />
          </div>

          <div className="absolute inset-x-0 top-0 hidden aspect-[1440/750] w-full [container-type:inline-size] lg:block">
            {/* The rails belong to the About act; the works frame has no
                room for them. */}
            <Rails show={at(p, RAILS_IN) > 0} fade={1 - travel} />

            {/* The copy travels the full height of the frame rather than
                sitting in it, so the whole of it is read on the way past
                instead of being clipped at the bottom edge. The travel is
                anchored in two units on purpose: it starts a whole viewport
                down, so it is below the fold whatever the window's height, and
                ends its own height up, so its last line clears the top. */}
            <div
              className="absolute inset-x-0 top-0"
              style={{
                transform: `translateY(calc(${(1 - rise) * 100}vh - ${rise * 100}%))`,
              }}
            >
              {/* Figma 289:30280: the column between the illustration and
                  the right rail, 683 wide at x 553, set 29.835/35.056 with a
                  blank line between the paragraphs. */}
              <div className="ml-[38.403%] w-[47.431%] font-display normal-case text-[2.072cqw] leading-[2.434cqw] text-strong [&>p+p]:mt-[2.434cqw]">
                {about.map((paragraph) => (
                  <p key={paragraph}>
                    <ScrollRevealText text={paragraph} variant="ink" />
                  </p>
                ))}
              </div>
            </div>

            <WorksReveal
              travel={travel}
              reveal={at(p, WORKS_IN)}
              show={at(p, BRACKETS_IN)}
              story={at(p, STORY_IN)}
              column={at(p, COLUMN)}
            />
          </div>

          <NavVeil shown={Math.min(at(p, VEIL_IN), 1 - at(p, VEIL_OUT))} />
        </div>
      </div>

      <FlowFallback />
    </>
  );
}

/**
 * The page climbs right up under the nav, which is transparent, so while it is
 * going past a band across the top of the window blurs it and washes it out
 * into the canvas before it reaches the nav's lines. Both fall off down the
 * band, so there is no edge where the copy goes soft.
 *
 * The blur is stacked in layers, each stronger than the last and masked to a
 * shorter stretch from the top, which gives a blur that deepens towards the
 * nav rather than one uniform frosted strip.
 */
/**
 * The band runs this far past the bottom of the nav, which is measured: below
 * `xl` its row wraps onto a second line and the nav grows. At 1440 that puts
 * the end of it at the rails' first word, which it leaves alone.
 */
const VEIL_PAST = 12;
const VEIL_LAYERS = [
  { blur: 2, to: 100 },
  { blur: 6, to: 70 },
  { blur: 14, to: 45 },
];

function NavVeil({ shown }: { shown: number }) {
  const [nav, setNav] = useState(126);

  useEffect(() => {
    const el = document.querySelector<HTMLElement>("[data-site-nav]");
    if (!el) return;
    const observer = new ResizeObserver(() => setNav(el.offsetHeight));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0"
      style={{ height: nav + VEIL_PAST, opacity: shown }}
    >
      {VEIL_LAYERS.map(({ blur, to }) => {
        const mask = `linear-gradient(to bottom, #000 ${to / 2}%, transparent ${to}%)`;
        return (
          <div
            key={blur}
            className="absolute inset-0"
            style={{
              backdropFilter: `blur(${blur}px)`,
              WebkitBackdropFilter: `blur(${blur}px)`,
              maskImage: mask,
              WebkitMaskImage: mask,
            }}
          />
        );
      })}
      <div className="absolute inset-0 bg-gradient-to-b from-canvas from-25% to-canvas/0" />
    </div>
  );
}

/**
 * A stable per-word offset, so the rails read as twenty separate words finding
 * their own beat rather than one block flashing in unison. Derived from the
 * word itself rather than `Math.random`, which would differ between the server
 * and client renders and blow up hydration.
 */
function stagger(word: string) {
  let hash = 0;
  for (const ch of word) hash = (hash * 31 + ch.charCodeAt(0)) % 4001;
  return hash;
}

/**
 * The word rails either side of the copy. They hold still for the whole
 * sequence — the middle is the only thing that moves — and each word runs the
 * hero's type/erase cycle on its own clock: the offsets scatter the starts,
 * and because the cycle length follows the word's length they keep drifting
 * apart instead of resynchronising.
 */
function Rails({ show, fade }: { show: boolean; fade: number }) {
  // The first time the rails come up, the whole cluster starts low and rises
  // into place while a mask cut to its resting box opens upward over it, so
  // the words surface from the bottom edge as the column climbs. It plays
  // once; after that the rails simply show, running their type/erase cycles.
  const [phase, setPhase] = useState<RailPhase>("waiting");

  useEffect(() => {
    if (!show || phase !== "waiting") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPhase(reduced ? "settled" : "rising");
  }, [show, phase]);

  useEffect(() => {
    if (phase !== "rising") return;
    const timer = window.setTimeout(() => setPhase("settled"), RISE_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  return (
    <div aria-hidden style={{ opacity: show ? fade : 0 }}>
      <Rail className="text-left" left={RAIL_LEFTS[0]} offset={0} phase={phase} />
      <Rail className="text-right" left={RAIL_LEFTS[1]} offset={1500} phase={phase} />
    </div>
  );
}

type RailPhase = "waiting" | "rising" | "settled";

function Rail({
  className,
  left,
  offset,
  phase,
}: {
  className: string;
  left: number;
  offset: number;
  phase: RailPhase;
}) {
  return (
    // The mask is the outer box, which stays put; the words rise inside it.
    <div
      className="absolute"
      style={{
        top: `${RAIL_TOP}%`,
        left: `${left}%`,
        width: `${RAIL_WIDTH}%`,
        ...(phase === "waiting"
          ? { clipPath: "inset(100% 0 0 0)" }
          : phase === "rising"
            ? { animation: `rail-mask ${RISE_MS}ms ${RISE_EASE} both` }
            : null),
      }}
    >
      <div
        className={`font-mono text-[1.111cqw] leading-normal tracking-[0.02em] uppercase [&>p]:mt-[0.278cqw] [&>p:first-child]:mt-0 ${className}`}
        style={
          phase === "rising"
            ? { animation: `rail-rise ${RISE_MS}ms ${RISE_EASE} both` }
            : undefined
        }
      >
        {aboutWords.map((word) =>
          phase === "settled" ? (
            // Once in place, each word picks up the type/erase cycle from
            // full, so the handover shows nothing.
            <TypedLines
              key={word}
              lines={[word]}
              delay={offset + stagger(word)}
              startFull
              lineClassName="text-navy"
            />
          ) : (
            <p key={word} className="text-navy">
              {word}
            </p>
          ),
        )}
      </div>
    </div>
  );
}

/** Below `lg` there is no stage to pin, so the same content simply stacks. */
function FlowFallback() {
  return (
    <div className="px-4 py-20 lg:hidden">
      <div className="font-display normal-case text-[24px] leading-[1.18] text-strong [&>p+p]:mt-[1.18em]">
        {about.map((paragraph) => (
          <p key={paragraph}>
            <ScrollRevealText text={paragraph} variant="ink" />
          </p>
        ))}
      </div>

      <ul
        aria-hidden
        className="mt-10 font-mono text-[13px] tracking-[0.02em] text-navy uppercase"
      >
        {aboutWords.map((word) => (
          <li key={word}>{word}</li>
        ))}
      </ul>
    </div>
  );
}
