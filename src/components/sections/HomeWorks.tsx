"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BlockReveal } from "@/components/BlockReveal";
import { ParallaxImage } from "@/components/ParallaxImage";
import { PlateOpener } from "@/components/PlateOpener";
import { RollingText } from "@/components/RollingText";
import { workNames, workStories } from "@/data/projects";

/**
 * Home-Works (Figma 309:30319): one tall frame, the "Selected works" heading
 * in the first screen of it and the works laid out in the screen below.
 *
 * The heading is what the services hand over to. Once its screen is in,
 * it comes in with the same navy block reveal as the headings across the site,
 * and from then on its letters roll over one at a time. Scrolling on, the frame goes up the way a page does, by the
 * distance Figma puts between the two, and brings the works to rest — where
 * the act is a single column of plates riding up past a still frame. Figma
 * draws the project at the top at full strength and the one coming up under
 * it at a fifth, so that is how every block is lit as the column passes. The
 * notes down the left and the highlight in the roll call follow whichever
 * project the column has brought to the top.
 */

/** How far below the heading's screen the works' screen starts: 824 of 1440. */
const DROP_CQW = 57.222;

/**
 * "Selected works" over the headline (Figma 310:30413): 648 wide at 396,309,
 * opened to 662 and kept centred, so the headline, set a letter to a box and
 * so without its kerning, still sits on Figma's three lines in Dinh Tuong.
 */
const HEADING = { x: 27, y: 41.2, w: 46 };
/** The headline's first line follows the label's by this much. */
const HEADLINE_AFTER_MS = 150;

/** The column of project blocks (309:30347) — 750 wide, starting at 442,110. */
const COLUMN = { x: 30.694, y: 14.667, w: 52.083 };

/**
 * One block, in `cqw` — the unit the stage is set in, and one the design's
 * pixels convert to by dividing by 14.4: a 50-tall title row, 17 of air, the
 * 750×504 plate, and 60 to the next title.
 */
const TITLE_CQW = 3.472;
const PLATE_GAP_CQW = 1.181;
const PLATE_CQW = 35.025;
const BLOCK_GAP_CQW = 4.167;
const BLOCK_STEP_CQW = TITLE_CQW + PLATE_GAP_CQW + PLATE_CQW + BLOCK_GAP_CQW;

/** A block that isn't the one at the top, as Figma draws Qash under Echo Verse. */
const DIMMED = 0.2;
/**
 * The block the column is leaving holds its full strength for this much of
 * the way to the next one, and only then dims — so it is still read as it
 * goes, rather than greying the moment the column moves.
 */
const LEAVING_HOLD = 0.6;

/** The same measurements as a share of the stage's height, 750 to its 1440. */
const asHeight = (cqw: number) => (cqw * 14.4 * 100) / 750;
const BLOCK_STEP_PCT = asHeight(BLOCK_STEP_CQW);
const PLATE_TOP_PCT = asHeight(TITLE_CQW + PLATE_GAP_CQW);
const DROP_PCT = asHeight(DROP_CQW);

/**
 * A plate reveals once, on a clock of its own, as it rises into frame: when its
 * top edge climbs past REVEAL_AT of the stage's height, the mask opens upward
 * from the plate's bottom edge while the picture slides up into it
 * (`rail-mask` and `plate-rise` in globals.css). Played on its own clock from
 * a point where more than half the plate is already in frame, the wipe is seen
 * climbing the picture rather than finishing below the fold.
 *
 * Scrolled back down below REVEAL_RESET, the plate closes again so the next
 * pass plays it again. The gap between the two lines is what keeps a plate
 * resting on the first one from flickering.
 */
const REVEAL_AT = 70;
const REVEAL_RESET = 100;
const REVEAL_MS = 1200;
const REVEAL_EASE = "cubic-bezier(0.33, 1, 0.68, 1)";

/**
 * A title comes in with the same block reveal as the headlines on /work, keyed
 * to its own edge, which crosses the frame a title-row before its plate does —
 * so it is read a beat before the picture wipes in under it. It plays once the
 * title is HEAD_TRIGGER of the way through a climb HEAD_SPAN tall from the
 * bottom edge, and is taken back if scrolled down past that again.
 */
const HEAD_SPAN = 20;
const HEAD_TRIGGER = 0.5;

/**
 * Figma draws the showcase artwork taller than the plate shows, so the picture
 * has room to travel through. The plates spend that travel over a narrower
 * stretch of their crossing than the cards on /work do: a plate here is wide
 * and short inside a frame that clips well above the bottom of the window, so
 * it is on screen briefly, and the drift has to happen while it is. The
 * picture is 45% taller than the plate — well past Figma's overhang — so the
 * drift is strong enough to be felt, not just seen.
 */
const PLATE_OVERHANG = 0.45;
const PLATE_BAND = [0.28, 0.72] as const;

/**
 * The notes down the left (309:30330, 380 wide at 16) and the roll call down
 * the right, set so the tops of their capitals sit on the line of the top
 * project's title — the three columns starting on one line. Measured off
 * Dinh Tuong (caps 0.7 of the em, ascent 1.05): the title's caps start 11
 * below the column's top, the notes' first line and the roll call's 5.1 and
 * 6.3 below the tops of their boxes.
 */
const NOTES = { x: 1.111, w: 26.389, top: `calc(${COLUMN.y}% + 0.424cqw)` };
const ROLL_TOP = `calc(${COLUMN.y}% + 0.340cqw)`;

const HEADLINE = "A few years, a few products, a lot of learning";

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function HomeWorks({
  enter,
  column,
  revealed,
  rolling,
}: {
  /** The frame going up from the heading's screen to the works', 0 → 1. */
  enter: number;
  /** And the column's run through the projects once it is there. */
  column: number;
  /** Whether its screen has come in, and the heading can come in with it. */
  revealed: boolean;
  /** Whether the heading's letters should be rolling — it is on screen. */
  rolling: boolean;
}) {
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
  /** Where the works' screen is, as a share of the stage's height below it. */
  const below = (1 - enter) * DROP_PCT;
  /** Everything but the column holds until the works' screen is home. */
  const settled = enter >= 1;

  /**
   * Which plates have risen far enough to play their reveal. Held in state
   * rather than read straight off the scroll so that each one flips once on
   * the way up and once on the way back, instead of at every frame near the
   * line.
   */
  const [risen, setRisen] = useState<boolean[]>(() => workStories.map(() => false));
  useEffect(() => {
    setRisen((prev) => {
      const next = prev.map((was, i) => {
        const plateTop = below + COLUMN.y + (i - depth) * BLOCK_STEP_PCT + PLATE_TOP_PCT;
        return was ? plateTop < REVEAL_RESET : plateTop <= REVEAL_AT;
      });
      return next.some((value, i) => value !== prev[i]) ? next : prev;
    });
  }, [below, depth]);

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* The heading's screen, going up as the works' screen comes in. */}
      <div
        className="absolute flex flex-col items-center gap-[2.153cqw] text-center"
        style={{
          left: `${HEADING.x}%`,
          top: `${HEADING.y}%`,
          width: `${HEADING.w}%`,
          transform: `translateY(${-enter * DROP_CQW}cqw)`,
        }}
      >
        <p className="font-text text-[1.389cqw] leading-[2.292cqw] text-black uppercase">
          <BlockReveal text="Selected works" play={revealed} lineClassName="mx-auto" />
        </p>
        <h2 className="font-display text-[5.556cqw] leading-[4.722cqw] text-strong">
          <BlockReveal
            text={HEADLINE}
            play={revealed}
            delay={HEADLINE_AFTER_MS}
            lineClassName="mx-auto"
            after={<RollingText text={HEADLINE} active={rolling} />}
          />
        </h2>
      </div>

      {/* The works' screen, which clips its own contents like every one of
          Figma's 1440×750 frames. */}
      <div
        className="absolute inset-0"
        style={{ transform: `translateY(${(1 - enter) * DROP_CQW}cqw)` }}
      >
        {/* The column of plates, riding up past the frame — and clipped to it.
            Without that the stage is only as tall as the design says while
            the window is taller, and the next project shows through in the
            strip below it however far down the column it has been pushed. */}
        <div data-parallax-bounds className="absolute inset-0 overflow-hidden">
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
              const shown = risen[i];
              const top = i === active;
              const headTop = below + COLUMN.y + (i - depth) * BLOCK_STEP_PCT;
              const head = clamp01((100 - headTop) / HEAD_SPAN);
              // Coming up, a block brightens as it nears the top; leaving, it
              // holds, then dims (LEAVING_HOLD).
              const off = i - depth;
              const lit =
                DIMMED +
                (1 - DIMMED) *
                  (off >= 0 ? clamp01(1 - off) : clamp01(1 - (-off - LEAVING_HOLD) / (1 - LEAVING_HOLD)));
              const live = shown && settled && top;

              return (
                <div
                  key={project.name}
                  style={{
                    marginTop: i === 0 ? 0 : `${BLOCK_GAP_CQW}cqw`,
                    opacity: lit,
                  }}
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
                    {/* Figma 309:30351 — white with the dot and the words in
                        ink on the project at the top, graphite with them in
                        white on the one under it. It leads to the project page
                        too, for anyone not using the plate's own cursor. */}
                    <Link
                      href={`/work/${project.slug}`}
                      tabIndex={live ? undefined : -1}
                      className={`flex items-center gap-[0.556cqw] px-[1.111cqw] py-[0.556cqw] transition-[opacity,background-color,color] duration-[600ms] ${
                        top ? "bg-white text-strong" : "bg-graphite text-white"
                      }`}
                      style={{
                        opacity: shown ? 1 : 0,
                        pointerEvents: live ? "auto" : "none",
                      }}
                    >
                      <span aria-hidden className="size-[0.347cqw] rounded-full bg-current" />
                      <span className="font-text text-[max(0.972cqw,var(--type-min,0px))] leading-none whitespace-nowrap uppercase">
                        View project
                      </span>
                    </Link>
                  </div>

                  {/* The mask opens upward from the plate's bottom edge while
                      the picture slides up into it — the two together are what
                      make a wipe read as the image arriving rather than being
                      uncovered. Until then it is shut, and the picture sits
                      low, ready. */}
                  <div
                    className="relative overflow-hidden bg-[#f8f7f2]"
                    style={{
                      marginTop: `${PLATE_GAP_CQW}cqw`,
                      height: `${PLATE_CQW}cqw`,
                      ...(shown
                        ? { animation: `rail-mask ${REVEAL_MS}ms ${REVEAL_EASE} both` }
                        : { clipPath: "inset(100% 0 0 0)" }),
                    }}
                  >
                    <div
                      className="absolute inset-0"
                      style={
                        shown
                          ? { animation: `plate-rise ${REVEAL_MS}ms ${REVEAL_EASE} both` }
                          : { transform: "translateY(20%)" }
                      }
                    >
                      {/* The plate is 52% of the frame wide, but the picture
                          is cut to the plate's height plus the drift's overhang
                          and keeps its own 3:2, so it is drawn a good deal
                          wider than the plate: 76% at most. Asking for that
                          is what keeps it sharp on a 2× screen. */}
                      <ParallaxImage
                        src={project.hero}
                        sizes="76vw"
                        overhang={PLATE_OVERHANG}
                        band={PLATE_BAND}
                      />
                    </div>
                    <PlateOpener story={project} enabled={live} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* The notes of whichever project the column has brought to the top. */}
        <div
          className="absolute flex flex-col gap-[1.389cqw] font-sans text-[max(0.972cqw,var(--type-min,0px))] leading-[1.389cqw] font-medium"
          style={{
            left: `${NOTES.x}%`,
            top: NOTES.top,
            width: `${NOTES.w}%`,
            opacity: notesFade,
          }}
        >
          <Note label="Project name">{notes.name}</Note>
          <Note label="Year">{notes.year}</Note>
          <Note label="Role">
            <span className="flex flex-col leading-[1.25cqw]">
              {notes.roles.map((role) => (
                <span key={role}>{role}</span>
              ))}
            </span>
          </Note>
          <Note label="About">{notes.about}</Note>
        </div>

        {/* The roll call down the right edge, the project at the top picked out. */}
        <div
          className="absolute flex flex-col gap-[0.139cqw] font-sans text-[max(1.111cqw,var(--type-min,0px))] leading-[1.528cqw] font-medium whitespace-nowrap"
          style={{ left: "88.056%", top: ROLL_TOP }}
        >
          {workNames.map((name) => (
            <p
              key={name}
              className={`transition-colors duration-300 ${
                name === notes.name ? "text-strong" : "text-faint"
              }`}
            >
              {name}
            </p>
          ))}
        </div>

        {/* "2024 — 2026 / WORKS", bottom left — it holds through every frame. */}
        <div
          className="absolute flex flex-col gap-[1.389cqw]"
          style={{ left: "1.111%", top: "81.6%", width: "20%" }}
        >
          <div className="flex items-center gap-[1.111cqw] font-sans text-[max(1.111cqw,var(--type-min,0px))] font-semibold text-strong uppercase">
            <span>2024</span>
            <span className="h-px flex-1 bg-graphite" />
            <span>2026</span>
          </div>
          <p className="text-center font-display text-[5.556cqw] leading-[4.722cqw] text-strong">
            works
          </p>
        </div>

        {/* Figma 309:30374 — 156×41 at 1268,670: "VIEW ALL" on a navy block,
            and the arrow in a 30-wide graphite square on its right end. It
            leads to /work, but only once the works are home: until then it
            can't be clicked or tabbed to. */}
        <Link
          href="/work"
          aria-label="View all projects"
          tabIndex={settled ? undefined : -1}
          className="absolute flex transition-[filter] duration-300 hover:brightness-110"
          style={{
            left: "88.056%",
            top: "89.333%",
            width: "10.833cqw",
            height: "2.847cqw",
            pointerEvents: settled ? "auto" : "none",
          }}
        >
          <span className="flex flex-1 items-center gap-[0.556cqw] bg-navy px-[1.111cqw] py-[0.556cqw]">
            <span aria-hidden className="size-[0.347cqw] rounded-full bg-white" />
            <span className="font-text text-[max(0.972cqw,var(--type-min,0px))] leading-none whitespace-nowrap text-white uppercase">
              View all
            </span>
          </span>
          <span aria-hidden className="relative w-[2.083cqw] shrink-0 overflow-clip bg-graphite">
            <span className="absolute inset-[26.67%_20%_26.67%_16.67%]">
              <Image src="/assets/icon-arrow-right.svg" alt="" fill sizes="20px" />
            </span>
          </span>
        </Link>

        {/* The plates and the roll call are a scrubbed animation, so the roll
            call is spelled out once for anything not reading it. */}
        <div className="sr-only">
          <ul>
            {workNames.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
        </div>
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
      <span className="w-[8.333cqw] shrink-0 text-grey">{label}</span>
      <span className="flex-1 text-strong">{children}</span>
    </div>
  );
}
