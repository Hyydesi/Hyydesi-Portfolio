"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BLOCK_MS, BLOCK_STAGGER_MS, BlockReveal, riseAfterHeading } from "@/components/BlockReveal";
import { OPENING_COLUMNS, OPENING_PALETTE, PixelWipe } from "@/components/PixelWipe";
import { RollingText } from "@/components/RollingText";
import { ScrollRevealText } from "@/components/ScrollRevealText";
import { TypedLines } from "@/components/TypedLines";
import { HomeHero } from "@/components/sections/HomeHero";
import { HomeServices, ServiceCaption } from "@/components/sections/HomeServices";
import { HomeWorks } from "@/components/sections/HomeWorks";
import { InfoExperiences } from "@/components/sections/InfoExperiences";
import { ScrollTextCylinder, TextCylinder } from "@/components/TextCylinder";
import { anton } from "@/components/anton";
import { LoopVideo } from "@/components/LoopVideo";
import { workStories } from "@/data/projects";
import { about, aboutMarks, aboutWords, experiencesIntro, services, servicesIntro } from "@/data/site";

/**
 * Home, as one pinned sequence (Figma 283:29567 → 273:28925 → 309:30319).
 *
 * The stage holds still while the scrollbar runs down a tall empty track, and
 * everything on screen is driven from how far down that track we are:
 *
 *   1. the home page shifts (Figma 543:36519): its left column goes up and
 *      the name slides left, drawing a film in after it at its right end;
 *      then the whole page goes up the way a page does, at the reader's own
 *      pace
 *   2. "I was created to create" turns up on a drum in navy, a word at a
 *      time, and rolls away over the top (TextCylinder)
 *   3. the About copy follows it up from below, inking in word by word, the
 *      rails typing either side of it
 *   4. the services come up over the end of it like the next page, and their
 *      row of cards runs sideways (or is dragged along)
 *   5. scrolling on past the last card pushes the whole of the services out
 *      to the left, the Experiences coming in from the right beside them, and
 *      their cards run past the standing logo, as on /info
 *   6. a band of pixels climbs the window and hands it over to the "Selected
 *      works" heading, which comes in once the band is through and then
 *      keeps its letters rolling over one at a time
 *   7. the heading goes up and the works come to rest under it, and the
 *      column runs through the projects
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
 * Before anything climbs, the home page shifts over this much scroll: the left
 * column up, the name left with the film behind it.
 */
const SHIFT_VH = 60;
/**
 * Then the home page's climb, in `vh` of scrolling: a screen's height over a
 * screen of scroll, so it moves under the wheel exactly as a page would.
 */
const LIFT_VH = 100;
/**
 * The line on its drum: it starts turning as the page sets off, so its first
 * word rises under the page's foot, and has turned its last word over the top
 * three screens of scroll later.
 */
const DRUM_FROM = SHIFT_VH + 30;
const DRUM_VH = 300;
/**
 * The About copy comes up from the bottom edge as the drum's last word rolls
 * away, at a calmer pace than a page's own, so it is read on the way rather
 * than scrolled past. Everything after it counts from here.
 */
const ABOUT_VH = DRUM_FROM + DRUM_VH - 40;
/**
 * How long the copy would take to cross the frame, from its top at the bottom
 * edge to its foot over the top. The wipe takes the screen before it gets
 * there.
 */
const COPY_VH = 320;
/**
 * The services come up from the bottom edge as the copy's last lines come up
 * to be inked, a screen's height over a screen of scroll — the copy climbs
 * more slowly, so the panel only catches its foot as it reaches the top.
 */
const SVC_FROM = ABOUT_VH + 215;
const SVC_VH = 100;
/**
 * After a beat on the first card, the row runs sideways a slot at a time,
 * each card back from the second slot to the first as the next rises into
 * it, about three and a half screens' width of travel over as many of scroll.
 */
const SVC_RUN_FROM = SVC_FROM + SVC_VH + 20;
const SVC_RUN_VH = 360;
/**
 * Straight on from the last card, the services go out to the left and the
 * Experiences come in from the right, a screen's width over a screen of
 * scroll, keeping the row's sideways motion going.
 */
const EXP_FROM = SVC_RUN_FROM + SVC_RUN_VH;
const EXP_VH = 100;
/**
 * Then, after a beat on the first card, the cards run past the logo: about
 * twice the scroll the column itself travels, so each can be read on the way.
 */
const EXP_RUN_FROM = EXP_FROM + EXP_VH + 20;
const EXP_RUN_VH = 280;
/**
 * The pixel wipe sets off after a beat on the last card, and hands the screen
 * over to the works.
 */
const WIPE_FROM = EXP_RUN_FROM + EXP_RUN_VH + 30;
const WIPE_VH = 100;
const WIPE_END = WIPE_FROM + WIPE_VH;
/** A beat on the heading, its letters rolling, before the works come up. */
const HOLD_VH = 60;
/**
 * The frame going up from the heading to the works: Figma puts 824 between
 * them, a little over a screen at 1440×750.
 */
const ENTER_FROM = WIPE_END + HOLD_VH;
const ENTER_VH = 110;
/**
 * And, after a beat on the first project, the column through all five, a
 * screen and a bit for each.
 */
const COLUMN_FROM = ENTER_FROM + ENTER_VH + 20;
const COLUMN_VH = 329;

/**
 * Scroll length of the pinned sequence, in `vh` of scrolling. The stage is
 * pinned for all but the last viewport of the track, so the track is one
 * viewport longer than this.
 */
const SCROLL_VH = COLUMN_FROM + COLUMN_VH + 21;
const TRACK_VH = SCROLL_VH + 100;

/** A phase, given in `vh` of scrolling, as a fraction of the sequence. */
const span = (from: number, to: number) => [from / SCROLL_VH, to / SCROLL_VH] as const;

const SHIFT = span(0, SHIFT_VH);
const LIFT = span(SHIFT_VH, SHIFT_VH + LIFT_VH);
const DRUM = span(DRUM_FROM, DRUM_FROM + DRUM_VH);
const TEXT_RISE = span(ABOUT_VH, ABOUT_VH + COPY_VH);
/**
 * The rails come in once the page's left column has gone from under the left
 * one and its right column from under the right.
 */
const RAILS_IN = span(ABOUT_VH + 80, ABOUT_VH + 120);
/**
 * The band under the nav comes up as the page starts to climb under it — the bio sits
 * just below the nav at rest, and would otherwise be washed out the moment
 * the wheel moves — and goes once the wipe has taken the copy away.
 *
 * It comes back while the heading goes up past the nav, and goes again before
 * the works' titles arrive just under it, where it would wash them out.
 */
const VEIL_IN = span(SHIFT_VH, SHIFT_VH + 15);
const VEIL_OUT = span(SVC_FROM + SVC_VH - 15, SVC_FROM + SVC_VH);
const VEIL_BACK = span(ENTER_FROM + ENTER_VH * 0.15, ENTER_FROM + ENTER_VH * 0.25);
const VEIL_GONE = span(ENTER_FROM + ENTER_VH * 0.8, ENTER_FROM + ENTER_VH * 0.95);
const SVC_IN = span(SVC_FROM, SVC_FROM + SVC_VH);
const SVC_RUN = span(SVC_RUN_FROM, SVC_RUN_FROM + SVC_RUN_VH);
const EXP_IN = span(EXP_FROM, EXP_FROM + EXP_VH);
const EXP_RUN = span(EXP_RUN_FROM, EXP_RUN_FROM + EXP_RUN_VH);
const WIPE = span(WIPE_FROM, WIPE_END);
const ENTER = span(ENTER_FROM, ENTER_FROM + ENTER_VH);
const COLUMN = span(COLUMN_FROM, COLUMN_FROM + COLUMN_VH);

/**
 * The rails, as percentages of the 1440×750 frame (Figma 273:28925): out at
 * the two edges, the copy between them.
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
/** The line the drum carries, a phrase to a face. */
const CREATED = ["I was", "created", "to", "create"];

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
    let frame = 0;

    const read = () => {
      frame = 0;
      if (!stage.matches) return setP(0);
      const box = el.getBoundingClientRect();
      // The stage is pinned for all but the last viewport of the track, so
      // that remainder is the full range of the sequence.
      const range = box.height - window.innerHeight;
      setP(range <= 0 ? 0 : clamp01(-box.top / range));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };

    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    stage.addEventListener("change", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      stage.removeEventListener("change", onScroll);
    };
  }, []);

  const rise = at(p, TEXT_RISE);
  const wipe = at(p, WIPE);
  const enter = at(p, ENTER);
  const svcIn = at(p, SVC_IN);
  const expIn = at(p, EXP_IN);

  // A drag along the services' row, in shares of its run, handed back to the
  // page as scroll — held to the run, so dragging past either end doesn't
  // carry the page on into the acts either side.
  const scrubServices = (share: number) => {
    const el = trackRef.current;
    if (!el) return;
    const range = el.getBoundingClientRect().height - window.innerHeight;
    const now = at(clamp01(-el.getBoundingClientRect().top / range), SVC_RUN);
    const by = clamp01(now + share) - now;
    if (!by) return;
    // The sequence is SCROLL_VH tall in scroll, so a vh of it is a vh of page.
    window.scrollBy({ top: (by * SVC_RUN_VH * window.innerHeight) / 100, behavior: "instant" });
  };

  return (
    <>
      <div
        ref={trackRef}
        className="relative lg:h-[var(--track)]"
        style={{ ["--track" as string]: `${TRACK_VH}vh` }}
      >
        <div className="lg:sticky lg:top-0 lg:h-screen lg:overflow-hidden">
          {/* The home frame, filling the window rather than the stage. */}
          <div className="lg:absolute lg:inset-0">
            <HomeHero shift={at(p, SHIFT)} lift={at(p, LIFT)} />
          </div>

          {/* The line on its drum, between the page and the About act, in the
              middle of the frame. */}
          <TextCylinder
            words={CREATED}
            progress={at(p, DRUM)}
            className={`absolute inset-0 hidden ${anton.className} text-[7vw] leading-none text-navy uppercase lg:flex`}
            style={{ visibility: at(p, DRUM) <= 0 || at(p, DRUM) >= 1 ? "hidden" : undefined }}
          />

          {/* The About act, gone from under the wipe once it has passed. Only
              copy and rails, nothing to press, so clicks go through to Home
              underneath. */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 hidden aspect-[1440/750] w-full [container-type:inline-size] lg:block"
            style={{ visibility: svcIn >= 1 ? "hidden" : undefined }}
          >
            <Rails show={at(p, RAILS_IN) > 0} />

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
              {/* Figma 289:30280: the column between the rails, 955 wide at
                  x 262, set 29.835/35.056 with a blank line between the
                  paragraphs. */}
              <div className="ml-[18.194%] w-[66.319%] font-display normal-case text-[2.072cqw] leading-[2.434cqw] text-strong [&>p+p]:mt-[2.434cqw]">
                {about.map((paragraph) => (
                  <p key={paragraph}>
                    <ScrollRevealText text={paragraph} variant="ink" marks={aboutMarks} />
                  </p>
                ))}
              </div>
            </div>
          </div>

          {/* The services, the next page coming up over the About copy, then
              pushed out to the left by the Experiences. */}
          <div
            className="absolute inset-0 hidden bg-canvas [container-type:inline-size] lg:block"
            style={{
              transform: `translate(${-expIn * 100}%, ${(1 - svcIn) * 100}%)`,
              visibility: svcIn <= 0 || expIn >= 1 ? "hidden" : undefined,
            }}
          >
            <HomeServices
              progress={at(p, SVC_RUN)}
              revealed={svcIn >= 1}
              rolling={svcIn >= 1 && expIn < 1}
              onScrub={scrubServices}
            />
          </div>

          {/* The Experiences, coming in from the right beside the services, and
              gone from under the wipe once it has passed. */}
          <div
            className="absolute inset-0 hidden bg-canvas [container-type:inline-size] lg:block"
            style={{
              transform: `translateX(${(1 - expIn) * 100}%)`,
              visibility: expIn <= 0 || wipe >= 1 ? "hidden" : undefined,
            }}
          >
            <ExperiencesHeading revealed={expIn >= 1} rolling={expIn >= 1 && wipe < 1} />
            {/* Figma 329:16581: 949 wide at 475, from the foot of the nav. The
                panel comes up bare, and the cards rise in once the heading's
                line is in. */}
            <div className="absolute inset-0" style={riseAfterHeading(expIn >= 1)}>
              <InfoExperiences
                progress={at(p, EXP_RUN)}
                className="lg:absolute lg:top-[8.75cqw] lg:bottom-0 lg:left-[32.986%] lg:w-[65.903%]"
              />
            </div>
          </div>

          {/* The works, gone until the wipe starts: at rest the layer still
              spans the frame and would take the clicks meant for Home. */}
          <div
            className="absolute inset-0 hidden lg:block"
            style={{ visibility: wipe <= 0 ? "hidden" : undefined }}
          >
            {/* On the band the site opened on, as the loading screen gave way. */}
            <PixelWipe progress={wipe} columns={OPENING_COLUMNS} palette={OPENING_PALETTE}>
              <div className="absolute inset-0 bg-canvas">
                <div className="absolute inset-x-0 top-0 aspect-[1440/750] w-full [container-type:inline-size]">
                  <HomeWorks
                    enter={enter}
                    column={at(p, COLUMN)}
                    revealed={wipe >= 1}
                    rolling={enter < 1}
                  />
                </div>
              </div>
            </PixelWipe>
          </div>

          <NavVeil
            shown={Math.max(
              Math.min(at(p, VEIL_IN), 1 - at(p, VEIL_OUT)),
              Math.min(at(p, VEIL_BACK), 1 - at(p, VEIL_GONE)),
            )}
          />
        </div>
      </div>

      <FlowFallback />
    </>
  );
}

/**
 * The Experiences' heading, down the left of the cards (Figma 330:16599): 329
 * wide at 73, from the foot of the nav — the line set 36/38 in the display
 * face, and 46 under it the note, 14 in Inter Medium and 285 wide.
 *
 * It comes in as the works' heading does: once the panel has come to rest,
 * with the navy block reveal, the note a beat after the line's last bar, and
 * from then on, while the panel is on screen, the line's letters roll over one
 * at a time.
 */
function ExperiencesHeading({ revealed, rolling }: { revealed: boolean; rolling: boolean }) {
  return (
    <div className="absolute top-[8.75cqw] left-[5.069%] flex w-[22.847cqw] flex-col gap-[3.194cqw] text-strong">
      <h2 className="font-display text-[2.5cqw] leading-[2.639cqw]">
        <BlockReveal
          text={experiencesIntro.heading}
          play={revealed}
          after={<RollingText text={experiencesIntro.heading} active={rolling} />}
        />
      </h2>
      <p className="w-[19.792cqw] font-sans text-[0.972cqw] leading-[normal] font-medium">
        <BlockReveal
          text={experiencesIntro.body}
          play={revealed}
          delay={BLOCK_MS / 2 + 3 * BLOCK_STAGGER_MS}
        />
      </p>
    </div>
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
function Rails({ show }: { show: boolean }) {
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
    <div aria-hidden style={{ opacity: show ? 1 : 0 }}>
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
              lineClassName="text-grey"
            />
          ) : (
            <p key={word} className="text-grey">
              {word}
            </p>
          ),
        )}
      </div>
    </div>
  );
}

/**
 * Below `lg` there is no stage to pin, so the same content simply stacks, and
 * the wipe and the works' column, which only exist as scrubbed movement, are
 * left out.
 */
function FlowFallback() {
  return (
    <div className="px-4 py-20 lg:hidden">
      {/* The line on its drum, turned by the scroll through its own stretch. */}
      <div className="-mx-4 -mt-20 mb-10">
        <ScrollTextCylinder
          words={CREATED}
          className={`${anton.className} text-[13vw] leading-none text-navy uppercase`}
        />
      </div>

      <div className="font-display normal-case text-[24px] leading-[1.18] text-strong [&>p+p]:mt-[1.18em]">
        {about.map((paragraph) => (
          <p key={paragraph}>
            <ScrollRevealText text={paragraph} variant="ink" marks={aboutMarks} />
          </p>
        ))}
      </div>

      {/* The column of words; left off a phone. */}
      <ul
        aria-hidden
        className="mt-10 font-mono text-[13px] tracking-[0.02em] text-grey uppercase max-md:hidden"
      >
        {aboutWords.map((word) => (
          <li key={word}>{word}</li>
        ))}
      </ul>

      {/* The services, one under another, read down the page with the rest. */}
      <div className="mt-24">
        <h2 className="font-display text-[28px] leading-[1.05] text-strong">
          <RollingText text={servicesIntro.heading} />
        </h2>
        <p className="mt-6 mb-10 max-w-[320px] font-sans text-[14px] leading-[normal] font-medium text-strong">
          {servicesIntro.body}
        </p>
        <ul className="flex flex-col gap-12">
          {services.map((service, i) => (
            <li key={service.title}>
              <div className="aspect-video overflow-hidden rounded-[12px] bg-white">
                {service.video ? (
                  <LoopVideo
                    src={service.video}
                    small={service.videoSmall}
                    poster={service.poster}
                    className="size-full object-cover"
                  />
                ) : null}
              </div>
              <div className="mt-4">
                <ServiceCaption service={service} index={i} compact />
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-24">
        <h2 className="font-display text-[28px] leading-[1.05] text-strong">
          <RollingText text={experiencesIntro.heading} />
        </h2>
        <p className="mt-6 mb-10 max-w-[320px] font-sans text-[14px] leading-[normal] font-medium text-strong">
          {experiencesIntro.body}
        </p>
        <InfoExperiences wheel={false} className="" />
      </div>

      <div className="mt-24 flex flex-col items-center gap-4 text-center">
        <p className="font-text text-[16px] leading-normal text-black uppercase">
          Selected works
        </p>
        <h2 className="font-display text-[40px] leading-[0.85] text-strong">
          <RollingText text="A few years, a few products, a lot of learning" />
        </h2>
      </div>

      {/* The works, just each one's plate with its name under it and the year
          at the other end, opening onto the project's page. */}
      <ul className="mt-12 flex flex-col gap-10">
        {workStories.map((story) => (
          <li key={story.slug}>
            <Link href={`/work/${story.slug}`} className="block">
              <span className="relative block aspect-[750/504] overflow-hidden rounded-[12px] bg-[#f8f7f2]">
                <Image src={story.hero} alt="" fill sizes="100vw" quality={90} className="object-cover" />
              </span>
              <span className="mt-3 flex items-baseline justify-between gap-4">
                <span className="font-display text-[24px] leading-[1.1] text-strong">{story.title}</span>
                <span className="font-sans text-[16px] leading-none font-medium text-strong">{story.year}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* And the way through to all of it: the desktop's "View all", on white
          here, the whole width, with the arrow in its graphite square. */}
      <Link href="/work" aria-label="View all projects" className="mt-12 flex h-11">
        <span className="flex flex-1 items-center gap-2 bg-white px-4">
          <span aria-hidden className="size-[5px] rounded-full bg-strong" />
          <span className="font-text text-[14px] leading-none text-strong uppercase">View all</span>
        </span>
        <span aria-hidden className="relative w-11 shrink-0 bg-graphite">
          <span className="absolute inset-[30%]">
            <Image src="/assets/icon-arrow-right.svg" alt="" fill sizes="20px" />
          </span>
        </span>
      </Link>
    </div>
  );
}
