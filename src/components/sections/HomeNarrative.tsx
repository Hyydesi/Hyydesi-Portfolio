"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { ScrollRevealText } from "@/components/ScrollRevealText";
import { TypedLines } from "@/components/TypedLines";
import { HEAD_IN, WorksReveal } from "@/components/sections/WorksReveal";
import { about, aboutWords, disciplines } from "@/data/site";

/**
 * Home, as one pinned sequence (Figma 156:13821 → 164:12875).
 *
 * The stage holds still while the scrollbar runs down a tall empty track, and
 * everything on screen is driven from how far down that track we are:
 *
 *   1. the hero lettering zooms in until the ink fills the frame, and clears
 *   2. the stage sits empty for a beat
 *   3. the About copy rises through it from below, rails typing either side
 *   4. a closed `[]` settles in the middle and opens on the first discipline,
 *      the rest spreading out beneath it
 *   5. the navy bar holds still while the list rides up through it, each name
 *      taking the last one's place, and then the brackets close again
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
 * Scroll length of the pinned sequence. The works column needs four block
 * heights of travel at the end of it, so the track is longer than the acts
 * before it would need — and every boundary below is scaled by the same ratio,
 * which leaves each of those acts exactly as many pixels of scroll as it had.
 */
const TRACK_VH = 1500;

/** Phase boundaries as a fraction of the track. */
const ZOOM_IN = [0.0, 0.0739] as const;
const HERO_FADE = [0.0493, 0.0756] as const;
/**
 * The copy sets off while the ink is still clearing, so it is already climbing
 * into frame as the hero goes. Waiting for the frame to empty first left a
 * stretch of blank canvas with nothing to say anything was coming.
 */
const RAILS_IN = [0.0493, 0.0862] as const;
const TEXT_RISE = [0.0394, 0.2875] as const;
const BRACKETS_IN = [0.2875, 0.3204] as const;
const OPEN = [0.3204, 0.3614] as const;
const CAROUSEL = [0.3614, 0.4436] as const;
/** The bar draws in to its own middle and goes… */
const BAR_CLOSE = [0.4436, 0.4723] as const;
/** …and only then do the brackets come back together, by now in ink. */
const BRACKET_CLOSE = [0.4723, 0.5011] as const;
/**
 * A beat on the bare `[]`, and then it becomes the frame around the works:
 * the two halves travel apart, grow, and turn to sand, with the cascade
 * fanning in behind them before they have finished.
 */
const WORKS_OPEN = [0.5216, 0.5914] as const;
const WORKS_IN = [0.5586, 0.6407] as const;
/** And then the run gives way to the first project at full size… */
const STORY_IN = [0.6736, 0.75] as const;
/** …and the column rides up through the rest of them, settling at the end. */
const COLUMN = [0.75, 0.985] as const;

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

/** How far the lettering is pushed before the ink covers the frame. */
const MAX_ZOOM = 26;
/**
 * Height of the copy block, in `cqw`. Every size in it is set in `cqw`, so its
 * height is a fixed multiple of the stage width rather than something that has
 * to be measured — 344px against a 1440px stage, plus a little clearance.
 *
 * The travel is anchored in two different units on purpose: it starts a whole
 * viewport down, so the block is below the fold whatever the window's height,
 * and ends one block-height up, so its last line clears the top of the frame.
 */
const COPY_CQW = 26;

/**
 * Stage geometry, as percentages of the 1440×750 frame. The rails and the bar
 * are placed from the same numbers that decide which rail rows the bar covers,
 * so the two can't drift apart.
 */
const RAIL_TOP = 23.333; //  y 175
const RAIL_STEP = 3.333; //  25 between rows
const RAIL_TEXT = 2.8; //    21 tall
const RAIL_LEFT = 1.111; //  x 16
const RAIL_WIDTH = 13.194; // 190 wide
/**
 * The first time the rails come up, each one starts low and rises into place
 * over this long while a mask cut to its resting box opens upward over it.
 * How far below it starts lives in the `rail-rise` keyframes in globals.css.
 */
const RISE_MS = 1200;
const RISE_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/**
 * The dial (Figma 165:13151), pulled the 8px onto true centre that the Figma
 * frame is off by. Everything below hangs off its middle, so the bar and the
 * list stay concentric with it.
 */
const DIAL_LEFT = 29.167;
const DIAL_TOP = 15.067;
const DIAL_WIDTH = 41.667; //  600 over 1440
const DIAL_HEIGHT = 80; //     600 over 750
const DIAL_MIDDLE = DIAL_TOP + DIAL_HEIGHT / 2;

const BAR_HEIGHT = 11.733; //  88 tall
const BAR_TOP = DIAL_MIDDLE - BAR_HEIGHT / 2;

/** One row of the list — 64 tall, as a share of the stage's height… */
const LIST_ROW = 8.533;
/** …and the same row and the gap below it, as a share of the stage's width. */
const LIST_ROW_CQW = 4.444;
const LIST_GAP_CQW = 2.361;
const LIST_STEP_CQW = LIST_ROW_CQW + LIST_GAP_CQW;
/** Puts the name on the bar, and so on the middle of the dial. */
const LIST_TOP = DIAL_MIDDLE - LIST_ROW / 2;

/**
 * The list never leaves the dial: it is four 64px rows and three 12px gaps,
 * so whichever name is on the bar, the block reaches at most 260px above or
 * below the middle — inside the dial's 300px radius.
 */

/**
 * The list is read off a convex mirror. Barrel distortion is radial, so it is
 * strongest furthest from the middle and nothing at all in it — the name on
 * the bar is the one place the surface is flat, which is why it is left
 * straight and only the names around it bend.
 *
 * Per row, per step away from the bar: how far the ends of a line ride up
 * around the bulge, how much a character leans, how much the row shrinks, and
 * how much the row is drawn back toward the middle as the surface turns away.
 */
const BULGE_CQW = 0.7;
const LEAN_DEG = 1.2;
const ROW_SHRINK = 0.08;
const ROW_PULL_CQW = 0.3;
/** Where the nearest unfocused name sits, and what each row past it keeps. */
const GREY_OPACITY = 0.5;
const ROW_FALLOFF = 0.62;

/**
 * The list is set in caps, which have no descenders, so their ink sits high in
 * the line box and a row centred by its box reads as sitting above the bar.
 * Dropping the list by this much puts the ink itself on the middle instead.
 *
 * It is a fixed share of the type size, not a number found by eye: with the
 * face's own ascent and descent, the gap between the box's middle and the
 * ink's middle works out at 0.1168 of the font size, and the font size here is
 * 5.556cqw.
 */
const CAPS_DROP_CQW = 0.649;

/** Share of each step spent holding still before moving on to the next. */
const STEP_HOLD = 0.65;

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
/** Progress through `[a, b]`, clamped flat outside it. */
const at = (p: number, [a, b]: readonly [number, number]) => clamp01((p - a) / (b - a));
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** Spreads `t` over `steps` integer stops, waiting at each before travelling. */
function stepped(t: number, steps: number) {
  const raw = t * steps;
  const index = Math.min(Math.floor(raw), steps - 1);
  const within = raw - index;
  return index + clamp01((within - STEP_HOLD) / (1 - STEP_HOLD));
}

export function HomeNarrative({ hero }: { hero: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(0);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    // Matches the `lg` breakpoint the pinned layers are gated on. Below it the
    // track is just the hero in flow, and reading scroll against it would zoom
    // the hero on a phone.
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

  const zoom = mix(1, MAX_ZOOM, at(p, ZOOM_IN));
  const heroOut = at(p, HERO_FADE);
  const rise = at(p, TEXT_RISE);
  const bracketsIn = at(p, BRACKETS_IN);
  const opened = at(p, OPEN);
  /** The bar's vertical collapse at the end: 0 full height, 1 gone. */
  const barGone = at(p, BAR_CLOSE);
  /** The brackets stay wide until the bar has left, then come together. */
  const nameOpen = clamp01(opened - at(p, BRACKET_CLOSE));
  // How far the list has ridden up, in rows. Each name rests on the bar for
  // most of its turn and then travels in the last third, rather than drifting
  // the whole way — otherwise a name wears the brackets while visibly sliding
  // off the bar they belong to.
  const slide = stepped(at(p, CAROUSEL), disciplines.length - 1);

  // The bar grows from the centre outwards, so it only reaches the rails at
  // the very end of the opening — which is exactly when they should flip.
  const barAtRails = opened * 50 >= 50 - RAIL_LEFT;

  const travel = at(p, WORKS_OPEN);
  // The works brackets open from an exact copy of the closed `[]`, so the two
  // are swapped outright rather than crossfaded: at `travel` 0 they are the
  // same glyphs in the same place, and fading between them over any distance
  // at all would only show the works pair ghosting away from the list's.
  const handOver = travel > 0 ? 1 : 0;

  return (
    <>
      <div
        ref={trackRef}
        className="relative lg:h-[var(--track)]"
        style={{ ["--track" as string]: `${TRACK_VH}vh` }}
      >
        <div className="lg:sticky lg:top-0 lg:h-screen lg:overflow-hidden">
          {/* The hero, on the stage it already builds for itself. The origin is
              the centre of the lettering box, so the push goes into the ink
              rather than the middle of the frame. */}
          <div
            className="lg:absolute lg:inset-x-0 lg:top-0"
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: "50% 43.733%",
              opacity: 1 - heroOut,
            }}
          >
            {hero}
          </div>

          <div className="absolute inset-x-0 top-0 hidden aspect-[1440/750] w-full [container-type:inline-size] lg:block">
            {/* The rails belong to the About and discipline acts; the works
                frame has no room for them. */}
            <Rails
              show={at(p, RAILS_IN) > 0}
              fade={1 - travel}
              onBar={barAtRails}
              shrink={barGone}
            />

            {/* The copy travels the full height of the frame rather than
                sitting in it, so the whole paragraph is read on the way past
                instead of being clipped at the bottom edge. */}
            <div
              className="absolute inset-x-0 top-0 text-center text-strong"
              style={{
                transform: `translateY(calc(${(1 - rise) * 100}vh - ${rise * COPY_CQW}cqw))`,
              }}
            >
              <div className="mx-auto w-[65.139%]">
                {/* Figma sets the heading 856 wide inside the 938 column, which
                    is what puts "a" at the end of the first line. */}
                <p className="mx-auto w-[91.26%] font-display normal-case text-[4.167cqw] leading-[4.722cqw]">
                  <ScrollRevealText text={about.heading} />
                </p>
                <p className="mt-[2.222cqw] font-text text-[1.667cqw] leading-[2.5cqw]">
                  <ScrollRevealText text={about.body} />
                </p>
              </div>
            </div>

            <Disciplines
              reveal={bracketsIn * (1 - handOver)}
              opened={opened}
              barGone={barGone}
              nameOpen={nameOpen}
              slide={slide}
            />

            <WorksReveal
              travel={travel}
              reveal={at(p, WORKS_IN)}
              show={handOver}
              story={at(p, STORY_IN)}
              column={at(p, COLUMN)}
            />
          </div>
        </div>
      </div>

      <FlowFallback />
    </>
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
 * Whether row `i` of a rail still sits within the band the navy bar occupies.
 * `shrink` is the bar's closing collapse, so as it draws in to its own middle
 * the outermost rows hand their white back first.
 */
function coveredByBar(i: number, shrink: number) {
  const centre = RAIL_TOP + i * RAIL_STEP + RAIL_TEXT / 2;
  const middle = BAR_TOP + BAR_HEIGHT / 2;
  const reach = (BAR_HEIGHT / 2) * (1 - shrink);
  return centre >= middle - reach && centre <= middle + reach;
}

/**
 * The word rails either side of the stage. They hold still for the whole
 * sequence — the middle is the only thing that moves — and each word runs the
 * hero's type/erase cycle on its own clock: the offsets scatter the starts,
 * and because the cycle length follows the word's length they keep drifting
 * apart instead of resynchronising.
 *
 * The rows the bar runs through are flipped to white. That is decided per row
 * rather than by clipping a second white copy of the rail: two copies would
 * each be running their own timers and would sooner or later fall out of step
 * with one another mid-word.
 */
function Rails({
  show,
  fade,
  onBar,
  shrink,
}: {
  show: boolean;
  fade: number;
  onBar: boolean;
  shrink: number;
}) {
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
      <Rail
        className="text-left"
        left={RAIL_LEFT}
        offset={0}
        onBar={onBar}
        shrink={shrink}
        phase={phase}
      />
      <Rail
        className="text-right"
        left={100 - RAIL_LEFT - RAIL_WIDTH}
        offset={1500}
        onBar={onBar}
        shrink={shrink}
        phase={phase}
      />
    </div>
  );
}

type RailPhase = "waiting" | "rising" | "settled";

function Rail({
  className,
  left,
  offset,
  onBar,
  shrink,
  phase,
}: {
  className: string;
  left: number;
  offset: number;
  onBar: boolean;
  shrink: number;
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
        {aboutWords.map((word, i) =>
          phase === "settled" ? (
            // Once in place, each word picks up the type/erase cycle from
            // full, so the handover shows nothing.
            <TypedLines
              key={word}
              lines={[word]}
              delay={offset + stagger(word)}
              startFull
              lineClassName={onBar && coveredByBar(i, shrink) ? "text-white" : "text-navy"}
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

/**
 * The `[]` and the list it opens onto.
 *
 * Closed, the two brackets sit together in the middle of the stage. Opening
 * widens the grid column between them from nothing to the width of the name,
 * so the gap is measured from the text actually rendered rather than a width
 * hard-coded from Figma. The rest of the list spreads out below at the same
 * time.
 *
 * After that the bar never moves: `slide` rides the list up through it a row
 * at a time, so each name in turn lands between the brackets.
 */
function Disciplines({
  reveal,
  opened,
  barGone,
  nameOpen,
  slide,
}: {
  reveal: number;
  opened: number;
  barGone: number;
  nameOpen: number;
  slide: number;
}) {
  const active = Math.round(slide);
  /** Everything that belongs to the bar leaves with it. */
  const withBar = opened * (1 - barGone);

  // The layer spans the stage and is invisible for most of the sequence, so
  // without `pointer-events-none` it would swallow selection of the copy
  // passing underneath it.
  return (
    <div className="pointer-events-none absolute inset-0" style={{ opacity: reveal }}>
      <img
        alt=""
        src="/assets/o-rotate.png"
        className="absolute animate-[o-rotate_44s_linear_infinite]"
        style={{
          top: `${DIAL_TOP}%`,
          left: `${DIAL_LEFT}%`,
          width: `${DIAL_WIDTH}%`,
          height: `${DIAL_HEIGHT}%`,
          opacity: withBar,
        }}
      />

      {/* Grows sideways on the way in, and on the way out draws in to its own
          middle instead — the brackets are left behind on bare canvas, which
          is why they have to be in ink by the time it has gone. */}
      <div
        className="absolute inset-x-0 bg-navy"
        style={{
          top: `${BAR_TOP}%`,
          height: `${BAR_HEIGHT}%`,
          transform: `scaleX(${opened}) scaleY(${1 - barGone})`,
        }}
      />

      {/* Sized by its own content rather than Figma's 419px column: that width
          belongs to Bebas Neue, which the site doesn't carry, and Unica77 is
          wider — a fixed column would wrap the list and clip the name between
          the brackets. Uppercase is explicit here because Unica77 has a
          lowercase, where the caps-only display face did not. */}
      <div
        // Spans the stage rather than being centred from `left: 50%`: an
        // absolutely placed box is sized shrink-to-fit, and from the halfway
        // mark that caps it at half the stage — narrower than the widest name,
        // which is what was shaving the first and last glyph.
        className="absolute inset-x-0 flex flex-col items-center text-center font-text leading-[4.444cqw] whitespace-nowrap uppercase"
        style={{
          gap: `${LIST_GAP_CQW}cqw`,
          top: `${LIST_TOP}%`,
          transform: `translateY(${CAPS_DROP_CQW - slide * LIST_STEP_CQW}cqw)`,
        }}
      >
        {disciplines.map((name, i) =>
          i === active ? (
            <div
              key={name}
              className="flex items-center text-[5.556cqw]"
              // Black while the bar isn't behind it — on the bare `[]` either
              // side of the sequence, white text would be invisible. The bar
              // grows from the centre, so it reaches the brackets almost at
              // once and the handover is over before it can be noticed.
              style={{
                color: `color-mix(in srgb, #fff ${clamp01(withBar / 0.12) * 100}%, var(--color-ink))`,
              }}
            >
              <span>[</span>
              {/* `0fr` collapses the column to nothing; `1fr` gives it the
                  name's own width, so the brackets meet in the middle. */}
              <div
                className="grid"
                style={{
                  gridTemplateColumns: `${nameOpen}fr`,
                  paddingInline: `${nameOpen * 0.6}cqw`,
                }}
              >
                {/* The name is set larger than the row's line box, so the
                    padding lifts the clip edges off its ascenders and
                    descenders and the negative margin takes that back out of
                    the layout, leaving the row its Figma height.

                    It is laid out twice on purpose. An overflow box anchors
                    its content at the start edge — `text-center` doesn't
                    survive the overflow — so a single copy would be eaten
                    from the right only. Instead the invisible copy gives the
                    `fr` track a width to close over, and the visible one is
                    centred on whatever is left of it, so the mask closes in
                    from both ends at once. */}
                <span className="relative -my-[2cqw] block overflow-hidden py-[2cqw]">
                  {/* The side padding leaves the open window a few pixels
                      wider than the text, so a glyph that paints past the
                      advance width this copy measures still has room. */}
                  <span aria-hidden className="invisible px-[0.4cqw]">
                    {name}
                  </span>
                  <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                    {name}
                  </span>
                </span>
              </div>
              <span>]</span>
            </div>
          ) : (
            <p
              key={name}
              // Set smaller than the name on the bar — and than Figma's 64 —
              // so the stack reads as one focused name among quieter ones and
              // sits comfortably inside the dial.
              className="text-[3.611cqw] text-faint"
              style={{
                // Each row keeps a fraction of the one before it, so the fall
                // away from the bar compounds instead of stepping evenly —
                // which is what the surface turning away actually looks like.
                opacity:
                  withBar * GREY_OPACITY * ROW_FALLOFF ** (Math.abs(i - active) - 1),
                // The spread only bites while the list is opening; `opened` is
                // 1 for the whole carousel, which leaves the rows where they
                // belong. The pull is the surface turning away underneath them.
                transform: [
                  `translateY(${mix(-3, 0, opened) - Math.sign(i - active) * ROW_PULL_CQW * (i - active) ** 2}cqw)`,
                  `scale(${1 - ROW_SHRINK * Math.abs(i - active)})`,
                ].join(" "),
              }}
            >
              <Curved name={name} depth={i - active} />
            </p>
          ),
        )}
      </div>
    </div>
  );
}

/**
 * One name, bent around the mirror. `depth` is how many rows it sits from the
 * bar, signed — rows below bow down through their middle and rows above bow
 * up, which is the way a bulge throws a straight line either side of its axis.
 *
 * The lift goes with the square of a character's distance from the middle of
 * the word, so the curve is a parabola rather than a tilt, and the characters
 * keep their own advance widths: the transforms are painted on afterwards and
 * the line still measures the same, so nothing reflows as the list rides up.
 *
 * The space between the words is a non-breaking one, and has to stay that way
 * — a plain space is trimmed away when it is the whole content of an
 * inline-block, which would run the two words together.
 */
function Curved({ name, depth }: { name: string; depth: number }) {
  if (depth === 0) return <>{name}</>;

  const chars = [...name];
  const middle = (chars.length - 1) / 2;

  return (
    <>
      {chars.map((ch, i) => {
        const u = middle === 0 ? 0 : (i - middle) / middle;
        return (
          <span
            key={i}
            className="inline-block"
            style={{
              transform: [
                `translateY(${-BULGE_CQW * u * u * depth}cqw)`,
                `rotate(${LEAN_DEG * u * depth}deg)`,
              ].join(" "),
            }}
          >
            {ch === " " ? " " : ch}
          </span>
        );
      })}
    </>
  );
}

/** Below `lg` there is no stage to pin, so the same content simply stacks. */
function FlowFallback() {
  return (
    <div className="px-4 py-20 lg:hidden">
      <p className="font-display normal-case text-[32px] leading-[1.13] text-strong">
        <ScrollRevealText text={about.heading} />
      </p>
      <p className="mt-6 font-text text-[18px] leading-[1.5] text-strong">
        <ScrollRevealText text={about.body} />
      </p>

      <ul
        aria-hidden
        className="mt-10 font-mono text-[13px] tracking-[0.02em] text-navy uppercase"
      >
        {aboutWords.map((word) => (
          <li key={word}>{word}</li>
        ))}
      </ul>

      <div className="mt-12 font-text leading-[1.1] uppercase">
        {disciplines.map((name, i) => (
          <p
            key={name}
            className={
              i === 0 ? "bg-navy text-[28px] text-white" : "text-[24px] text-faint"
            }
          >
            {i === 0 ? `[ ${name} ]` : name}
          </p>
        ))}
      </div>
    </div>
  );
}
