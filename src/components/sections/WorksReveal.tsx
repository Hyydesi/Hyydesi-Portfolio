"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BlockReveal } from "@/components/BlockReveal";
import { ParallaxImage } from "@/components/ParallaxImage";
import { PlateOpener } from "@/components/PlateOpener";
import { workCards, workNames, workStories } from "@/data/projects";

/**
 * Home-Works (Figma 171:13157) and the projects it opens onto
 * (175:10187 → 184:18746).
 *
 * The pair of brackets is the hinge between the acts. It arrives as the bare
 * black `[]` the discipline list closed down to, then travels apart on a
 * diagonal, grows to the size Figma draws it at, and turns from ink to sand,
 * ending as the frame around the works. The cascade fans in behind it.
 *
 * Scrolling on hands over once more: the cascade clears, the brackets go with
 * it, and the lead card flies out of its place in the run to become the first
 * project's plate. From there the act is a single column of five plates riding
 * up past a still frame — Figma draws one frame per project and they are the
 * same layout with the column at a different offset, so that is how it is
 * built. The notes down the left and the highlight in the roll call follow
 * whichever project the column has brought to the top.
 *
 * The brackets are the same glyphs the list used, not the vectors Figma
 * exports: they have to start as an exact continuation of the closed `[]`, and
 * a swap to a different shape mid-journey would show.
 */

/**
 * Where the closed `[]` sits when the discipline list hands over, measured off
 * the running page rather than taken from Figma — the whole point is to start
 * exactly where the other act stopped.
 */
const FROM = {
  open: { x: 49.151, y: 56.311 },
  close: { x: 50.849, y: 56.311 },
};

/**
 * And where Figma puts them once open: the `[` up at 160,110 and the `]` down
 * at 1268,503, each 40×176, given here as the centre of that box.
 */
const TO = { open: { x: 12.501, y: 26.4 }, close: { x: 89.446, y: 78.8 } };

/**
 * Figma's bracket stands 176 tall on a 1440 stage. The glyph's own ink is
 * 0.831em, and it is set at 5.556cqw, so it has to grow by this much to match.
 */
const BRACKET_SCALE = 2.647;

/** The column of project blocks (184:18739) — 750 wide, starting at 442,110. */
const COLUMN = { x: 30.694, y: 14.667, w: 52.083 };

/**
 * One block, in `cqw` — the unit the stage is set in, and one the design's
 * pixels convert to by dividing by 14.4: a 50-tall title row, 17 of air, then
 * the 420 plate.
 */
const TITLE_CQW = 3.472;
const PLATE_GAP_CQW = 1.181;
const PLATE_CQW = 29.167;

/**
 * Figma leaves 60 between one plate and the next title, which reads as one
 * project treading on the heels of the last. 160 puts the next one right off
 * the bottom of the frame instead, so each project has the stage to itself
 * when it comes to rest and the mask carries the whole of its arrival. The
 * number is what it is because the block starts 110 down and the frame is 750
 * tall: anything over 153 clears it, and this leaves a little to spare.
 */
const BLOCK_GAP_CQW = 11.111;
const BLOCK_STEP_CQW = TITLE_CQW + PLATE_GAP_CQW + PLATE_CQW + BLOCK_GAP_CQW;

/** The same measurements as a share of the stage's height, 750 to its 1440. */
const asHeight = (cqw: number) => (cqw * 14.4 * 100) / 750;
const BLOCK_STEP_PCT = asHeight(BLOCK_STEP_CQW);
const PLATE_TOP_PCT = asHeight(TITLE_CQW + PLATE_GAP_CQW);

/**
 * A plate reveals once, on a clock of its own, as it rises into frame: when its
 * top edge climbs past REVEAL_AT of the stage's height, the mask opens upward
 * from the plate's bottom edge while the picture slides up into it
 * (`rail-mask` and `plate-rise` in globals.css).
 *
 * It used to be scrubbed off the scroll, and finished while the plate's bottom
 * edge — the one the mask opens from — was still below the frame, so the wipe
 * played out where nobody could see it and a wheel step carried it past in a
 * frame or two. Played on its own clock from a point where more than half the
 * plate is already in frame, on a curve that doesn't spend its speed in the
 * part still hidden, the wipe is seen climbing the picture.
 *
 * Scrolled back down below REVEAL_RESET, the plate closes again so the next
 * pass plays it again. The gap between the two lines is what keeps a plate
 * resting on the first one from flickering.
 */
const REVEAL_AT = 70;
const REVEAL_RESET = 100;
const REVEAL_MS = 1200;
const REVEAL_EASE = "cubic-bezier(0.33, 1, 0.68, 1)";
/** The first plate's picture settles this far as the card lands on it. */
const SLIDE_CQW = 4;

/**
 * A heading arrives the same way, climbing into a mask cut to its own line —
 * but keyed to its own edge, which crosses the frame a title-row before the
 * plate does, so it is read a beat before the picture wipes in under it.
 *
 * A heading climbs in less than half the stretch its picture takes, so it is up
 * and readable while the wipe underneath it is still running.
 *
 * The first project's heading is the exception: its plate is uncovered by the
 * card from the run landing on it rather than by rising into frame, so there is
 * no edge to key from. It waits for that card to finish growing and then takes
 * this much of the column's own run to climb — scrubbed like everything else
 * rather than playing on a clock of its own.
 */
const HEAD_SPAN = 20;
/**
 * The heading itself no longer climbs: it is shown with the same block reveal
 * as the headlines on /work, set off once its climb is this far along and
 * taken back if the column is scrolled up past that point again.
 */
const HEAD_TRIGGER = 0.5;
/** Exported because the scroll lock has to know when the heading is up. */
export const HEAD_IN = 0.025;

/**
 * Figma draws the showcase artwork 505 tall against the 420 the plate shows,
 * so the picture has exactly a fifth of the plate to travel through and needs
 * no scaling up to find it.
 *
 * The plates spend that travel over a narrower stretch of their crossing than
 * the cards on /work do. A plate here is wide and short inside a frame that
 * clips well above the bottom of the window, so it is on screen briefly; the
 * same distance covered in less of that time is what makes the drift read at
 * all rather than passing for a still.
 */
const PLATE_OVERHANG = 0.2;
const PLATE_BAND = [0.28, 0.72] as const;

/** The notes down the left (175:10266) — 380 wide at 16,183. */
const NOTES = { x: 1.111, y: 24.4, w: 26.389 };

/**
 * The lead card doesn't hand over to a separate plate, it *becomes* one. The
 * two pictures are different crops of different shapes — a 277×330 portrait in
 * the run, a 750×420 landscape in the column — so growing one on top of the
 * other only ever reads as a wide strip appearing over a tall card. Instead
 * the box itself walks from one slot to the other, both width and height, and
 * the pictures cross over inside it while `object-cover` keeps each of them
 * filling whatever shape the box is passing through.
 */
const LEAD = workCards[0];
const LEAD_SLOT = {
  x: LEAD.x,
  y: LEAD.y,
  w: LEAD.w,
  // The card's 277:330 as a share of the stage's height rather than its width.
  h: LEAD.w * (1440 / 750) * (330 / 277),
};
/** Which lands exactly on the first block's plate, with the column at rest. */
const PLATE_SLOT = { x: COLUMN.x, y: 23.6, w: COLUMN.w, h: 56 };

/**
 * The card in the run and the plate it opens into are the same photograph, the
 * card being a close view of the phone that stands in the middle of it. So the
 * two are one picture here, not two crossfaded: it starts held at this much and
 * pulls back to whole as the box grows, which is what makes the change read as
 * one continuous movement rather than as an image swap. 1.6 is where a centre
 * crop of the plate matches what Figma draws on the card, checked against the
 * two renders side by side.
 */
const LEAD_ZOOM = 1.6;

/**
 * And held this much lower while it is a card, so the phone sits off the top
 * edge rather than flush against it. It comes back to nothing by the time the
 * plate is full size, where the framing is Figma's own.
 */
const LEAD_DROP_CQW = 2;

/**
 * How far a card rises under the cursor. The lift is written to `translate`
 * rather than `transform`, which the scrub is already using — CSS keeps the
 * two properties apart, so this one can carry a transition without smearing
 * every scrubbed frame along with it. The easing overshoots a little on the
 * way up, which is what makes it read as a card being picked up.
 */
const LIFT_CQW = 1;

/**
 * How the four behind the lead leave once it steps out of the run. Each swings
 * onto one track under the plate, so the diagonal straightens into a single
 * line trailing downward, and then carries on down that track and out of the
 * bottom of the frame — they are not faded away, they leave. The rightmost
 * sets off first, having the furthest to travel, and the rest follow across to
 * the left, which is what makes four cards leaving read as one gesture rather
 * than four.
 *
 * All four head for the same point just past the bottom edge. It is the stagger
 * that spaces them out on the way, not four parked slots: at any moment they
 * are strung along one track at different depths, which is the line — and one
 * that is always moving, rather than forming and then being cleared away.
 *
 * The sideways part of the move runs at twice the speed of the downward part,
 * so a card is on the track early and spends the rest of its journey simply
 * falling down it.
 */
const LINE_EXIT_Y = 102;
const LINE_STAGGER = 0.1;
const LINE_SLIDE = 0.42;
const LIFT_EASE = "translate 420ms cubic-bezier(0.34, 1.56, 0.64, 1)";

/** The card's corner, which the plate doesn't have. */
const CARD_RADIUS_CQW = 1.111;
const CARD_BORDER_CQW = 0.208;

const mix = (from: number, to: number, t: number) => from + (to - from) * t;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function WorksReveal({
  travel,
  reveal,
  show,
  story,
  column,
}: {
  travel: number;
  reveal: number;
  /**
   * Held at 0 until the discipline list hands over. Its own brackets are wide
   * around whichever name is on the bar for most of that act, so a pair parked
   * at the closed position would sit over the middle of it the whole time.
   */
  show: number;
  /** The cascade giving way to the first project. */
  story: number;
  /** And the column's run through the rest of them. */
  column: number;
}) {
  const dealt = stagger(reveal, 0, workCards.length);

  /**
   * The card and the first plate are the same picture in the same place by the
   * time the morph ends, so they are swapped outright there rather than
   * crossfaded — a crossfade would only show both at half strength.
   */
  const landed = story >= 1 ? 1 : 0;

  /** How far down the column we are, in blocks. */
  const depth = column * (workStories.length - 1);
  const active = Math.round(depth);
  const notes = workStories[active];
  /**
   * The notes fade out and back as the column passes between two projects, so
   * the swap reads as one set of words giving way to the next rather than as a
   * caption changing under a picture that is still moving.
   */
  const notesFade = clamp01(1 - 2 * Math.abs(depth - active));

  /**
   * Which plates have risen far enough to play their reveal. Held in state
   * rather than read straight off `depth` so that each one flips once on the
   * way up and once on the way back, instead of at every frame near the line.
   */
  const [risen, setRisen] = useState<boolean[]>(() => workStories.map(() => false));
  useEffect(() => {
    setRisen((prev) => {
      const next = prev.map((was, i) => {
        const plateTop = COLUMN.y + (i - depth) * BLOCK_STEP_PCT + PLATE_TOP_PCT;
        return was ? plateTop < REVEAL_RESET : plateTop <= REVEAL_AT;
      });
      return next.some((value, i) => value !== prev[i]) ? next : prev;
    });
  }, [depth]);

  /** Which card of the run the cursor is over, if the run is still a run. */
  const [lifted, setLifted] = useState<number | null>(null);
  const liftable = story === 0;
  const lift = (i: number) =>
    liftable && lifted === i ? `0 -${LIFT_CQW}cqw` : "0 0";

  return (
    <div className="pointer-events-none absolute inset-0">
      <Bracket
        glyph="["
        from={FROM.open}
        to={TO.open}
        travel={travel}
        show={show * (1 - story)}
      />
      <Bracket
        glyph="]"
        from={FROM.close}
        to={TO.close}
        travel={travel}
        show={show * (1 - story)}
      />

      {/* The run is clipped to the frame like everything else Figma draws in
          it, so the four cards that peel off downward are gone once they pass
          the bottom edge rather than carrying on down the window. */}
      <div className="absolute inset-0 overflow-hidden">
        {/* The lead card, opening out of the run into the first plate. */}
        <div
          className="absolute overflow-hidden bg-[#f8f7f2]"
          style={{
            left: `${mix(LEAD_SLOT.x, PLATE_SLOT.x, story)}%`,
            top: `${mix(LEAD_SLOT.y, PLATE_SLOT.y, story)}%`,
            width: `${mix(LEAD_SLOT.w, PLATE_SLOT.w, story)}%`,
            height: `${mix(LEAD_SLOT.h, PLATE_SLOT.h, story)}%`,
            borderRadius: `${mix(CARD_RADIUS_CQW, 0, story)}cqw`,
            border: `${mix(CARD_BORDER_CQW, 0, story)}cqw solid var(--color-line)`,
            opacity: dealt * (1 - landed),
            transform: `translateY(${mix(4, 0, dealt)}cqw)`,
            translate: lift(0),
            transition: LIFT_EASE,
            pointerEvents: liftable && dealt > 0.9 ? "auto" : "none",
          }}
          onMouseEnter={() => setLifted(0)}
          onMouseLeave={() => setLifted((cur) => (cur === 0 ? null : cur))}
        >
          <div
            className="absolute inset-0"
            style={{
              transform: `translateY(${mix(LEAD_DROP_CQW, 0, story)}cqw) scale(${mix(LEAD_ZOOM, 1, story)})`,
            }}
          >
            <Image
              src={workStories[0].hero}
              alt={workStories[0].name}
              fill
              sizes="53vw"
              className="object-cover"
            />
          </div>
        </div>

        {/* Its label in the run, handing over to the column's own titles. */}
        <p
          className="absolute font-mono text-[1.111cqw] font-bold text-muted"
          style={{
            left: `${LEAD.x}%`,
            top: `${LEAD.y + LEAD_SLOT.h}%`,
            width: `${LEAD.w}%`,
            marginTop: "0.556cqw",
            opacity: dealt * (1 - story),
            translate: lift(0),
            transition: LIFT_EASE,
          }}
        >
          {LEAD.label}
        </p>

        {/* The rest of the run, each dealt a beat after the one before it, so it
          reads as opening out rather than landing at once, and clearing away
          when the lead steps out of the line. They are drawn after the lead
          because Figma stacks them that way: Echo sits at the bottom of the
          pile with every later project laid over it. */}
        {workCards.slice(1).map((card, i) => {
          const beat = stagger(reveal, i + 1, workCards.length);
          // Right to left: the last card of the run is the first to set off.
          const queued = (workCards.length - 2 - i) * LINE_STAGGER;
          const slide = clamp01((story - queued) / LINE_SLIDE);
          const lane = PLATE_SLOT.x + PLATE_SLOT.w / 2 - card.w / 2;
          return (
            <div
              key={card.label}
              className="absolute"
              style={{
                left: `${mix(card.x, lane, clamp01(slide * 2))}%`,
                top: `${mix(card.y, LINE_EXIT_Y, slide)}%`,
                width: `${card.w}%`,
                opacity: beat,
                transform: `translateY(${mix(4, 0, beat)}cqw)`,
                translate: lift(i + 1),
                transition: LIFT_EASE,
                pointerEvents: liftable && beat > 0.9 ? "auto" : "none",
              }}
              onMouseEnter={() => setLifted(i + 1)}
              onMouseLeave={() =>
                setLifted((cur) => (cur === i + 1 ? null : cur))
              }
            >
              <div className="relative aspect-[277/330] w-full overflow-hidden rounded-[1.111cqw] border-[0.208cqw] border-line bg-white">
                <Image
                  src={card.src}
                  alt=""
                  fill
                  sizes="20vw"
                  className="object-cover"
                />
              </div>
              <p className="mt-[0.556cqw] font-mono text-[1.111cqw] font-bold text-muted">
                {card.label}
              </p>
            </div>
          );
        })}
      </div>

      {/* The column of plates, riding up past the frame — and clipped to it,
          the way every one of Figma's 1440×750 frames clips its own contents.
          Without that the stage is only as tall as the design says while the
          window is taller, and the next project shows through in the strip
          below it however far down the column it has been pushed. */}
      <div
        data-parallax-bounds
        className="absolute inset-0 overflow-hidden"
        style={{ opacity: story }}
      >
        <div
          className="absolute"
          style={{
            left: `${COLUMN.x}%`,
            top: `${COLUMN.y}%`,
            width: `${COLUMN.w}%`,
            transform: `translateY(${-depth * BLOCK_STEP_CQW}cqw)`,
          }}
        >
          {workStories.map((project, i) => {
            // Whether this plate is up. The first one is uncovered by the card
            // landing on it; the rest play their own reveal as they rise.
            const shown = i === 0 ? landed === 1 : risen[i];

            const headTop = COLUMN.y + (i - depth) * BLOCK_STEP_PCT;
            const head =
              i === 0
                ? clamp01(column / HEAD_IN)
                : clamp01((100 - headTop) / HEAD_SPAN);

            return (
              <div
                key={project.name}
                style={{ marginTop: i === 0 ? 0 : `${BLOCK_GAP_CQW}cqw` }}
              >
                <div
                  className="flex items-center justify-between"
                  style={{ height: `${TITLE_CQW}cqw` }}
                >
                  <p
                    className="flex items-center font-display text-[2.778cqw] leading-none text-strong"
                    style={{ height: `${TITLE_CQW}cqw` }}
                  >
                    <BlockReveal text={project.title} play={head >= HEAD_TRIGGER} />
                  </p>
                  {/* Figma 205:20646 — white, with the dot and the words in ink.
                      It leads to the project page too, for anyone not using
                      the plate's own cursor to get there. */}
                  <Link
                    href={`/work/${project.slug}`}
                    tabIndex={shown && landed === 1 ? undefined : -1}
                    className="flex items-center gap-[0.556cqw] bg-white px-[1.111cqw] py-[0.556cqw] transition-opacity duration-[600ms]"
                    style={{
                      opacity: shown ? 1 : 0,
                      pointerEvents: shown && landed === 1 ? "auto" : "none",
                    }}
                  >
                    <span
                      aria-hidden
                      className="size-[0.347cqw] rounded-full bg-strong"
                    />
                    <span className="font-text text-[0.972cqw] leading-none whitespace-nowrap text-strong uppercase">
                      View project
                    </span>
                  </Link>
                </div>

                {/* The mask opens upward from the plate's bottom edge while the
                  picture slides up into it — the two together are what make a
                  wipe read as the image arriving rather than being uncovered.
                  Until then it is shut, and the picture sits low, ready. */}
                <div
                  className="relative overflow-hidden bg-[#f8f7f2]"
                  style={{
                    marginTop: `${PLATE_GAP_CQW}cqw`,
                    height: `${PLATE_CQW}cqw`,
                    ...(i === 0
                      ? { clipPath: `inset(${(1 - landed) * 100}% 0 0 0)` }
                      : shown
                        ? { animation: `rail-mask ${REVEAL_MS}ms ${REVEAL_EASE} both` }
                        : { clipPath: "inset(100% 0 0 0)" }),
                  }}
                >
                  <div
                    className="absolute inset-0"
                    style={
                      i === 0
                        ? { transform: `translateY(${(1 - landed) * SLIDE_CQW}cqw)` }
                        : shown
                          ? { animation: `plate-rise ${REVEAL_MS}ms ${REVEAL_EASE} both` }
                          : { transform: "translateY(20%)" }
                    }
                  >
                    <ParallaxImage
                      src={project.hero}
                      sizes="53vw"
                      overhang={PLATE_OVERHANG}
                      band={PLATE_BAND}
                    />
                  </div>
                  <PlateOpener story={project} enabled={shown && landed === 1} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* The notes of whichever project the column has brought to the top. */}
      <div
        className="absolute flex flex-col gap-[1.389cqw] font-sans text-[0.972cqw] leading-[1.181cqw] font-medium"
        style={{
          left: `${NOTES.x}%`,
          top: `${NOTES.y}%`,
          width: `${NOTES.w}%`,
          opacity: story * notesFade,
        }}
      >
        <Note label="Project name">{notes.name}</Note>
        <Note label="Year">{notes.year}</Note>
        <Note label="Role">
          <span className="flex flex-col gap-[0.417cqw]">
            {notes.roles.map((role) => (
              <span key={role}>{role}</span>
            ))}
          </span>
        </Note>
        <Note label="About">{notes.about}</Note>
      </div>

      {/* The roll call down the right edge, the played project picked out. */}
      <div
        className="absolute flex flex-col gap-[0.556cqw] font-sans text-[1.111cqw] font-medium whitespace-nowrap"
        style={{ left: "88.056%", top: "14.667%", opacity: reveal }}
      >
        {workNames.map((name) => (
          <p
            key={name}
            style={{
              color:
                name === notes.name
                  ? `color-mix(in srgb, var(--color-strong) ${story * 100}%, var(--color-faint))`
                  : "var(--color-faint)",
            }}
          >
            {name}
          </p>
        ))}
      </div>

      {/* "2024 — 2026 / WORKS", bottom left — it holds through every frame. */}
      <div
        className="absolute flex flex-col gap-[1.389cqw]"
        style={{ left: "1.111%", top: "81.6%", width: "20%", opacity: reveal }}
      >
        <div className="flex items-center gap-[1.111cqw] font-sans text-[1.111cqw] font-semibold text-strong uppercase">
          <span>2024</span>
          <span className="h-px flex-1 bg-graphite" />
          <span>2026</span>
        </div>
        <p className="text-center font-display text-[5.556cqw] leading-[4.722cqw] text-strong">
          works
        </p>
      </div>

      {/* Figma 205:20630 — 156×41 at 1268,670: "VIEW ALL" on a navy block, and
          the arrow in a 30-wide graphite square on its right end. It leads to
          /work, but only once it has come up: until then it can't be clicked
          or tabbed to, since there is nothing on screen to show it is there. */}
      <Link
        href="/work"
        aria-label="View all projects"
        tabIndex={story > 0.9 ? undefined : -1}
        className="absolute flex transition-[filter] duration-300 hover:brightness-110"
        style={{
          left: "88.056%",
          top: "89.333%",
          width: "10.833cqw",
          height: "2.847cqw",
          opacity: story,
          pointerEvents: story > 0.9 ? "auto" : "none",
        }}
      >
        <span className="flex flex-1 items-center gap-[0.556cqw] bg-navy px-[1.111cqw] py-[0.556cqw]">
          <span aria-hidden className="size-[0.347cqw] rounded-full bg-white" />
          <span className="font-text text-[0.972cqw] leading-none whitespace-nowrap text-white uppercase">
            View all
          </span>
        </span>
        <span aria-hidden className="relative w-[2.083cqw] shrink-0 overflow-clip bg-graphite">
          <span className="absolute inset-[26.67%_20%_26.67%_16.67%]">
            <Image src="/assets/icon-arrow-right.svg" alt="" fill sizes="20px" />
          </span>
        </span>
      </Link>

      {/* Nothing above is reachable — the whole act is a scrubbed animation —
          so the roll call is spelled out once for anything not reading it. */}
      <div className="sr-only">
        <h2>Works</h2>
        <ul>
          {workNames.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** One "label — value" line of the project's notes. */
function Note({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-[0.556cqw]">
      <span className="w-[8.333cqw] shrink-0 text-faint">{label}</span>
      <span className="flex-1 text-strong">{children}</span>
    </div>
  );
}

/**
 * One bracket on its way out. Positioned by the centre of its own box, which
 * is what makes the start state line up with the `[]` it is taking over from.
 */
function Bracket({
  glyph,
  from,
  to,
  travel,
  show,
}: {
  glyph: string;
  from: { x: number; y: number };
  to: { x: number; y: number };
  travel: number;
  show: number;
}) {
  return (
    <span
      className="absolute font-text text-[5.556cqw] leading-[4.444cqw]"
      style={{
        left: `${mix(from.x, to.x, travel)}%`,
        top: `${mix(from.y, to.y, travel)}%`,
        transform: `translate(-50%, -50%) scale(${mix(1, BRACKET_SCALE, travel)})`,
        color: `color-mix(in srgb, var(--color-sand) ${travel * 100}%, var(--color-ink))`,
        opacity: show,
      }}
    >
      {glyph}
    </span>
  );
}

/** Spreads `t` across `count` items so each starts a little after the last. */
function stagger(t: number, index: number, count: number) {
  const lead = 0.5; // share of the run given over to the stagger
  const start = (index / count) * lead;
  const span = 1 - lead;
  return Math.max(0, Math.min(1, (t - start) / span));
}
