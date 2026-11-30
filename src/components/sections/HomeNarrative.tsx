"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BLOCK_MS, BLOCK_STAGGER_MS, BlockReveal, riseAfterHeading } from "@/components/BlockReveal";
import { OPENING_COLUMNS, OPENING_PALETTE, PixelWipe } from "@/components/PixelWipe";
import { RollingText } from "@/components/RollingText";
import { AboutFlow, AboutIntro } from "@/components/sections/HomeAbout";
import { HomeHero } from "@/components/sections/HomeHero";
import { HomeServices, ServiceCaption } from "@/components/sections/HomeServices";
import { HomeWorks } from "@/components/sections/HomeWorks";
import { InfoExperiences } from "@/components/sections/InfoExperiences";
import { LoopVideo } from "@/components/LoopVideo";
import { workStories } from "@/data/projects";
import { experiencesIntro, services, servicesIntro } from "@/data/site";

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
 *   2. the About act (HomeAbout): the line comes up into the middle as the
 *      page goes, its dot marks lighting up; it goes up to the top, a window
 *      opens under it with the work sliding by inside, and the window deals
 *      itself out into a row that drifts slowly to the left
 *   3. the services come up over the end of it like the next page, a screen
 *      of introduction ("Tech, with a little soul") and then a screen to each
 *      discipline: their names and lists scroll up the left while
 *      each one's clip slides up into the frame on the right
 *   4. scrolling on past the last discipline pushes the whole of the services out
 *      to the left, the "Selected works" heading coming in from the right
 *      beside them, and once it is home its letters keep rolling over one at
 *      a time
 *   5. the heading goes up and the works come to rest under it, and the
 *      column runs through the projects
 *   6. a band of pixels climbs the window over the last project and hands it
 *      over to the Experiences, whose cards run past the standing logo, as on
 *      /info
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
 * The About act sets off as the page goes up, its line coming up into the
 * middle of the window; then, after a beat, the line goes up to the top, the
 * window opening under it as it nears; and after a beat on the window the row
 * is dealt out. Everything after it counts from here.
 */
const ABOUT_VH = SHIFT_VH + LIFT_VH - 30;
/**
 * The About act's resting place: its line at the top and its body in. From
 * here one turn of the wheel carries the page on, the services coming up from
 * the bottom edge over it a screen's height over a screen of scroll, and one
 * turn back brings it back (see HANDOVER).
 */
const ABOUT_REST = ABOUT_VH + 190;
const SVC_FROM = ABOUT_REST;
const SVC_VH = 100;
/**
 * After a beat on their introduction, the services go on through the
 * disciplines a screen of scroll to each, as their left-hand column is a
 * screen to each.
 */
const SVC_RUN_FROM = SVC_FROM + SVC_VH + 20;
const SVC_RUN_VH = 100 * services.length;
/**
 * Straight on from the last card, the services go out to the left and the
 * works come in from the right, a screen's width over a screen of scroll,
 * keeping the row's sideways motion going.
 */
const WORKS_FROM = SVC_RUN_FROM + SVC_RUN_VH;
const WORKS_VH = 100;
/** A beat on the heading, its letters rolling, before the works come up. */
const HOLD_VH = 60;
/**
 * The frame going up from the heading to the works: Figma puts 824 between
 * them, a little over a screen at 1440×750.
 */
const ENTER_FROM = WORKS_FROM + WORKS_VH + HOLD_VH;
const ENTER_VH = 110;
/**
 * And, after a beat on the first project, the column through all five, a
 * screen and a bit for each.
 */
const COLUMN_FROM = ENTER_FROM + ENTER_VH + 20;
const COLUMN_VH = 329;
/**
 * The pixel wipe sets off after a beat on the last project, and hands the
 * screen over to the Experiences.
 */
const WIPE_FROM = COLUMN_FROM + COLUMN_VH + 30;
const WIPE_VH = 100;
const WIPE_END = WIPE_FROM + WIPE_VH;
/**
 * Then, after a beat on the first card, the cards run past the logo: about
 * twice the scroll the column itself travels, so each can be read on the way.
 */
const EXP_RUN_FROM = WIPE_END + 20;
const EXP_RUN_VH = 280;

/**
 * Scroll length of the pinned sequence, in `vh` of scrolling. The stage is
 * pinned for all but the last viewport of the track, so the track is one
 * viewport longer than this.
 */
const SCROLL_VH = EXP_RUN_FROM + EXP_RUN_VH + 21;
const TRACK_VH = SCROLL_VH + 100;

/** A phase, given in `vh` of scrolling, as a fraction of the sequence. */
const span = (from: number, to: number) => [from / SCROLL_VH, to / SCROLL_VH] as const;

const SHIFT = span(0, SHIFT_VH);
const LIFT = span(SHIFT_VH, SHIFT_VH + LIFT_VH);
/**
 * The About act: the layer is there from ABOUT_VH, and its line comes in
 * once the page has all but gone (REVEAL); a beat on it in the middle, then
 * it goes up a screen's height over most of a screen of scroll, the window
 * opening under it (on its own clock from there) as it nears the top, and
 * the body coming up a beat behind.
 */
const ABOUT_IN = span(ABOUT_VH, ABOUT_VH + 70);
const REVEAL = 0.5;
const HEAD_UP = span(ABOUT_VH + 90, ABOUT_VH + 170);
const OPEN_AT = 0.8;
const BODY_IN = span(ABOUT_VH + 150, ABOUT_VH + 190);
/**
 * The band under the nav comes up as the page starts to climb under it — the bio sits
 * just below the nav at rest, and would otherwise be washed out the moment
 * the wheel moves — and goes as the About line sets off for the top, where
 * it rests just under the nav.
 *
 * It comes back while the heading goes up past the nav, and goes again before
 * the works' titles arrive just under it, where it would wash them out.
 */
const VEIL_IN = span(SHIFT_VH, SHIFT_VH + 15);
const VEIL_OUT = span(ABOUT_VH + 90, ABOUT_VH + 110);
const VEIL_BACK = span(ENTER_FROM + ENTER_VH * 0.15, ENTER_FROM + ENTER_VH * 0.25);
const VEIL_GONE = span(ENTER_FROM + ENTER_VH * 0.8, ENTER_FROM + ENTER_VH * 0.95);
const SVC_IN = span(SVC_FROM, SVC_FROM + SVC_VH);
const SVC_RUN = span(SVC_RUN_FROM, SVC_RUN_FROM + SVC_RUN_VH);
const WORKS_IN = span(WORKS_FROM, WORKS_FROM + WORKS_VH);
const ENTER = span(ENTER_FROM, ENTER_FROM + ENTER_VH);
const COLUMN = span(COLUMN_FROM, COLUMN_FROM + COLUMN_VH);
const WIPE = span(WIPE_FROM, WIPE_END);
const EXP_RUN = span(EXP_RUN_FROM, EXP_RUN_FROM + EXP_RUN_VH);

/**
 * The hand-over between the About act and the services, played whole on one
 * turn of the wheel: the page glides between the act at rest and the
 * services fully in, and the rest of the gesture (a trackpad's coast too,
 * until the wheel has been still GESTURE_GAP_MS) is swallowed.
 */
const HANDOVER: readonly [number, number] = [ABOUT_REST, SVC_FROM + SVC_VH];
const HANDOVER_MS = 1200;
const GESTURE_GAP_MS = 250;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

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

  const wipe = at(p, WIPE);
  const enter = at(p, ENTER);
  const svcIn = at(p, SVC_IN);
  const worksIn = at(p, WORKS_IN);

  // Whether the About act's row is out yet. Until it is, the page is held at
  // the act's resting place rather than carried on past its show.
  const aboutSettled = useRef(false);
  const onAboutSettled = useCallback((settled: boolean) => {
    aboutSettled.current = settled;
  }, []);

  // One turn of the wheel across the hand-over plays it whole (HANDOVER).
  useEffect(() => {
    const stage = window.matchMedia("(min-width: 64rem)");
    let gliding = 0;
    let last = 0;
    let swallow = false;
    const glide = (to: number) => {
      const from = window.scrollY;
      const start = performance.now();
      const step = (now: number) => {
        const t = clamp01((now - start) / HANDOVER_MS);
        window.scrollTo({ top: from + (to - from) * easeInOut(t), behavior: "instant" });
        gliding = t < 1 ? requestAnimationFrame(step) : 0;
      };
      gliding = requestAnimationFrame(step);
    };
    const onWheel = (event: WheelEvent) => {
      const el = trackRef.current;
      if (!stage.matches || !el || event.deltaY === 0) return;
      const now = performance.now();
      if (now - last > GESTURE_GAP_MS) swallow = false;
      last = now;
      if (gliding || swallow) {
        event.preventDefault();
        return;
      }
      // Where the page is in the sequence, in vh of scrolling.
      const top = el.getBoundingClientRect().top + window.scrollY;
      const vh = window.innerHeight / 100;
      const at = (window.scrollY - top) / vh;
      const [rest, end] = HANDOVER;
      const down = event.deltaY > 0;
      // The row still coming in: held at rest, brought back to it if the
      // wheel got past, and the rest of the gesture spent there.
      if (down && !aboutSettled.current && at >= rest - 1 && at < end) {
        event.preventDefault();
        swallow = true;
        if (at > rest + 0.5) glide(top + rest * vh);
        return;
      }
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (down ? at >= rest - 1 && at < end - 1 : at > rest + 1 && at <= end + 1) {
        event.preventDefault();
        swallow = true;
        glide(top + (down ? end : rest) * vh);
      }
    };
    // And the same hold for the keys and the scrollbar, which the wheel
    // handler never sees: back to rest, at once, while the row comes in.
    const onScroll = () => {
      const el = trackRef.current;
      if (!stage.matches || !el || gliding || aboutSettled.current) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const vh = window.innerHeight / 100;
      const at = (window.scrollY - top) / vh;
      const [rest, end] = HANDOVER;
      if (at > rest + 1 && at < end) window.scrollTo({ top: top + rest * vh, behavior: "instant" });
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(gliding);
    };
  }, []);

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

          {/* The About act, there from when its line starts to come up until
              the services have covered it. Only "Discover more" takes a
              click; the rest goes through to Home underneath. */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 hidden aspect-[1440/750] w-full [container-type:inline-size] lg:block"
            style={{ visibility: at(p, ABOUT_IN) <= 0 || svcIn >= 1 ? "hidden" : undefined }}
          >
            <AboutIntro
              revealed={at(p, ABOUT_IN) >= REVEAL}
              headUp={at(p, HEAD_UP)}
              open={at(p, HEAD_UP) >= OPEN_AT}
              bodyIn={at(p, BODY_IN)}
              running={at(p, ABOUT_IN) > 0 && svcIn < 1}
              onSettled={onAboutSettled}
            />
          </div>

          {/* The services, the next page coming up over the About copy, then
              pushed out to the left by the works. */}
          <div
            className="absolute inset-0 hidden bg-canvas [container-type:inline-size] lg:block"
            style={{
              transform: `translate(${-worksIn * 100}%, ${(1 - svcIn) * 100}%)`,
              visibility: svcIn <= 0 || worksIn >= 1 ? "hidden" : undefined,
            }}
          >
            <HomeServices
              progress={at(p, SVC_RUN)}
              revealed={svcIn >= 1}
              rolling={svcIn >= 1 && worksIn < 1}
            />
          </div>

          {/* The works, coming in from the right beside the services, and
              gone from under the wipe once it has passed. */}
          <div
            className="absolute inset-0 hidden bg-canvas lg:block"
            style={{
              transform: `translateX(${(1 - worksIn) * 100}%)`,
              visibility: worksIn <= 0 || wipe >= 1 ? "hidden" : undefined,
            }}
          >
            <div className="absolute inset-x-0 top-0 aspect-[1440/750] w-full [container-type:inline-size]">
              <HomeWorks
                enter={enter}
                column={at(p, COLUMN)}
                revealed={worksIn >= 1}
                rolling={worksIn >= 1 && enter < 1}
              />
            </div>
          </div>

          {/* The Experiences, gone until the wipe starts: at rest the layer
              still spans the frame and would take the clicks meant for Home. */}
          <div
            className="absolute inset-0 hidden lg:block"
            style={{ visibility: wipe <= 0 ? "hidden" : undefined }}
          >
            {/* On the band the site opened on, as the loading screen gave way. */}
            <PixelWipe progress={wipe} columns={OPENING_COLUMNS} palette={OPENING_PALETTE}>
              <div className="absolute inset-0 bg-canvas [container-type:inline-size]">
                <ExperiencesHeading revealed={wipe >= 1} rolling={wipe >= 1} />
                {/* Figma 329:16581: 949 wide at 475, from the foot of the nav.
                    The cards rise in once the heading's line is in. */}
                <div className="absolute inset-0" style={riseAfterHeading(wipe >= 1)}>
                  <InfoExperiences
                    progress={at(p, EXP_RUN)}
                    className="lg:absolute lg:top-[8.75cqw] lg:bottom-0 lg:left-[32.986%] lg:w-[65.903%]"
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
 * Below `lg` there is no stage to pin, so the same content simply stacks, and
 * the wipe and the works' column, which only exist as scrubbed movement, are
 * left out.
 */
function FlowFallback() {
  return (
    <div className="px-4 py-20 lg:hidden">
      <AboutFlow />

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

      <div className="mt-24">
        <h2 className="font-display text-[28px] leading-[1.05] text-strong">
          <RollingText text={experiencesIntro.heading} />
        </h2>
        <p className="mt-6 mb-10 max-w-[320px] font-sans text-[14px] leading-[normal] font-medium text-strong">
          {experiencesIntro.body}
        </p>
        <InfoExperiences wheel={false} className="" />
      </div>
    </div>
  );
}
