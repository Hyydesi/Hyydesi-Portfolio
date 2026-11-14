"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useEffect, useState } from "react";
import { GhostType, ghostTypeMs } from "@/components/GhostType";
import { GlyphLottery } from "@/components/GlyphLottery";
import { TypeOn } from "@/components/TypeOn";
import { WordmarkTech } from "@/components/WordmarkTech";
import { useIntroSettled } from "@/components/useIntroSettled";
import { WalkingFigure } from "@/components/WalkingFigure";
import { home, site } from "@/data/site";

/**
 * Home (Figma 597:27245): the services, tools and media down the left; the
 * featured projects and what Hyydesi is doing now down the right; the bio at
 * the top with a row of three figures under it and the founding line under
 * those; the figure of Hyydesi standing between the copy and the right-hand
 * column; and across the foot, the name in navy, as wide as everything right
 * of the left column.
 *
 * It enters once the page is clear: every line of copy types itself on, the
 * figures spin in like slot reels (GlyphLottery), the figure of Hyydesi comes
 * up under a mask, and the name switches on like a neon sign.
 *
 * Scrolled, it first shifts (Figma 543:36519): the left column goes up out of
 * the way and the name slides over to the left, drawing a film in after it at
 * its right end. Then the page goes up the way a page does and leaves the
 * screen to the About act (Figma 273:28925). `shift` and `lift` are those two,
 * each 0 → 1, driven by HomeNarrative from the pinned track. The shift reaches
 * the copy through a custom property rather than as a prop, so the copy isn't
 * rendered again on every frame of it.
 *
 * Across the width everything is a share of the 1440 frame and type is in
 * `cqw`, like the rest of the home stage. Down the height the top of the page
 * is placed from the top, and the rows at the foot from the bottom, but never
 * lower than Figma draws them: a tall window leaves room under the page
 * rather than stretching it apart, and a short one keeps the name whole.
 *
 * Below `lg` it stacks in flow and nothing moves, the name in navy leading
 * the page, under the nav.
 */

/**
 * Where the entrance starts counting from, in ms after the page is clear. Under
 * the intro that is the moment the page starts to rise; arriving from another
 * page there is nothing to wait for.
 */
const AFTER_INTRO = 700;
const AFTER_NAVIGATION = 150;

/**
 * Figma's small caps: Inter Medium 10 down either side, Bold 14 for the
 * founding — on the font's own line height (Figma's "auto", about 1.2), not
 * the looser 1.5 `leading-normal` gives, so the lists run 13 a line as drawn.
 */
const LIST = "font-sans text-[12px] leading-normal font-medium uppercase lg:text-[0.694cqw] lg:leading-[1.2]";
const SMALL =
  "font-sans text-[14px] leading-normal font-bold tracking-[0.02em] uppercase lg:text-[0.972cqw] lg:leading-[1.214]";

/**
 * How wide each figure's line runs before it wraps, as Figma sets them: 180,
 * 156, 159. From `lg` only, where the hero is the container `cqw` measures.
 */
const STAT_CAPTION = ["lg:max-w-[12.5cqw]", "lg:max-w-[10.833cqw]", "lg:max-w-[11.042cqw]"];

/** Everything right of the left column starts here: 262 of 1440. */
const MAIN_LEFT = "lg:left-[18.194%]";

/**
 * The shift, at its end (Figma 543:36519): the left column 310 higher, the
 * name at 16 rather than 262. `--shift` runs 0 → 1.
 */
const COLUMN_UP = { transform: "translateY(calc(var(--shift, 0) * -21.528cqw))" };
const NAME_OVER = { transform: "translateX(calc(var(--shift, 0) * -17.083cqw))" };
/**
 * The right-hand column fades as the figure sets off across it: `--walk` is
 * how far through his walk he is (WalkingFigure), and his first step is
 * about 0.15 of it.
 */
const MAKE_WAY = { opacity: "calc(1 - clamp(0, (var(--walk, 0) - 0.12) * 4, 1))" };

export function HomeHero({ shift = 0, lift = 0 }: { shift?: number; lift?: number }) {
  const enter = useEnter();
  const climb = lift ? `translateY(${-lift * 100}vh)` : undefined;

  return (
    <section
      id="home"
      data-typing={enter === null ? undefined : ""}
      className="relative flex w-full flex-col gap-12 px-4 pt-[150px] pb-16 max-md:pt-[64px] lg:block lg:h-screen lg:overflow-hidden lg:p-0 lg:[container-type:inline-size]"
      style={{ ["--enter" as string]: `${enter ?? 0}ms` }}
    >
      <div
        className="max-lg:contents lg:absolute lg:inset-0"
        style={{ transform: climb, ["--shift" as string]: shift }}
      >
        <Copy enter={enter} />
        <Figure shift={shift} />
      </div>
    </section>
  );
}

/**
 * The figure of Hyydesi (Figma 609:35310: 289 × 432 at 896,89), a clip of him
 * idling — hands in pockets, tipping his head — cut out of its ground so he
 * stands on the page itself; as the hero shifts he turns and walks off to the
 * right (WalkingFigure). The clip is narrower than Figma's still, so the box
 * is 164 wide, as tall as the still's and on the same centre. On a phone it
 * comes under the name. Pressed, he dances.
 *
 * Outside the memoised copy, since the walk follows the shift frame by frame.
 */
function Figure({ shift }: { shift: number }) {
  return (
    <div className="relative aspect-[380/1000] w-[85px] max-lg:order-1 lg:absolute lg:top-[6.181cqw] lg:left-[66.604%] lg:w-[11.389cqw]"
    >
      <span className="sr-only">
        Hyydesi Phan, illustrated head to toe, hands in his pockets and tipping his head: a beanie
        and glasses under a grey hood, a green bomber, wide black trousers and tan boots.
      </span>
      <WalkingFigure shift={shift} maskAt={350} />
    </div>
  );
}

/**
 * The offset the entrance counts from, or `null` while the page is still
 * covered. Whether an intro was covering it is read once, on mount.
 */
function useEnter() {
  const settled = useIntroSettled();
  const [covered, setCovered] = useState(false);

  useEffect(() => {
    setCovered(document.documentElement.dataset.intro === "playing");
  }, []);

  return settled ? (covered ? AFTER_INTRO : AFTER_NAVIGATION) : null;
}

/**
 * The bio's opening sentence is typed; the rest is what Ghost Type offers and
 * accepts after it.
 */
const BIO_CUT = home.bio.indexOf(". ") + 1;
const BIO_AT = 200;
/** The bio is written in this long, its natural hand sped up to fit. */
const BIO_MS = 1500;
const BIO_PACE = BIO_MS / ghostTypeMs(home.bio.slice(0, BIO_CUT), home.bio.slice(BIO_CUT));
/**
 * The figures wait for the bio to be written out, then spin in one after
 * another; each caption is typed once the figure above it has landed.
 */
const FIGURES_AT = BIO_AT + BIO_MS + 150;
const FIGURE_STEP = 150;
const CAPTION_AFTER = 650;

/**
 * The page. Memoised: the lift re-renders the hero on every scroll frame, and
 * this is a thousand characters of spans that never change. `enter` changes
 * once, when the page is clear.
 */
const Copy = memo(function Copy({ enter }: { enter: number | null }) {
  return (
    <>
      {/* Left (Figma 467:27663, at 16,154 and 166 wide): services and tools,
          60 apart. Like the media, left off a phone. */}
      <div
        className="flex flex-col gap-10 max-lg:order-5 max-md:hidden lg:absolute lg:top-[10.694cqw] lg:left-[1.111%] lg:w-[11.528%] lg:gap-[4.167cqw]"
        style={COLUMN_UP}
      >
        <List label="Services" items={home.services} at={150} />
        <List label="Main tools" items={home.tools} at={550} />
      </div>

      {/* Left, foot: the media links and the scroll cue under them, 32 apart.
          Figma ends it at y 713. */}
      <div
        className="flex flex-col gap-8 max-lg:order-6 max-md:hidden lg:absolute lg:bottom-[max(2.569cqw,calc(100%-49.514cqw))] lg:left-[1.111%] lg:w-[11.528%] lg:gap-[2.222cqw]"
        style={COLUMN_UP}
      >
        <div className="flex flex-col gap-2 lg:gap-[0.556cqw]">
          <p className={`${LIST} tracking-[0.02em] text-faint`}>
            <TypeOn text="Media" at={300} />
          </p>
          <ul className={`${LIST} flex flex-col gap-px text-strong`}>
            {home.media.map((item, i) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors duration-300 hover:text-navy"
                >
                  <TypeOn text={item.label} at={400 + i * 60} step={24} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="hidden font-sans text-[11px] leading-[15px] font-semibold text-faint uppercase lg:block lg:text-[0.694cqw] lg:leading-[1.042cqw]">
          <TypeOn text="(Scroll)" at={900} />
        </p>
      </div>

      {/* Right (Figma 599:27349, at 1240,241 and 166 wide, set flush right):
          the featured projects and what Hyydesi is doing now, 60 apart. */}
      <div
        className="flex flex-col gap-10 max-lg:order-7 max-md:hidden lg:absolute lg:top-[16.736cqw] lg:left-[86.111%] lg:w-[11.528%] lg:items-end lg:gap-[4.167cqw] lg:text-right"
        style={MAKE_WAY}
      >
        <List label="Featured projects" items={home.featured} at={350} />
        <List label="Currently" items={home.currently} at={750} />
      </div>


      {/* The bio (Figma 597:27288: 545 wide at 262,154). Unica77 Regular
          24/35, the About tag in its first line, centred on the capitals of
          "Telling" beside it; Figma leaves room for the
          tag with a run of spaces, which an indent does without depending on
          the width of a space. */}
      <div className={`relative max-lg:order-2 lg:absolute lg:top-[10.694cqw] lg:w-[37.847cqw] ${MAIN_LEFT}`}>
        <p className="absolute top-[3px] left-0 flex w-[66px] justify-center bg-tag py-px lg:top-[0.104cqw] lg:w-[5.729cqw] lg:py-[0.095cqw]">
          <span className="font-sans text-[13px] leading-normal font-bold tracking-[0.02em] text-muted uppercase lg:text-[1.146cqw]">
            <TypeOn text="About" at={150} />
          </span>
        </p>
        <p className="font-text text-[24px] leading-[1.375] font-normal text-strong indent-[78px] lg:text-[1.667cqw] lg:leading-[2.431cqw] lg:indent-[6.389cqw]">
          {/* Written like an editor taking an AI completion (GhostType). */}
          <GhostType
            text={home.bio.slice(0, BIO_CUT)}
            completion={home.bio.slice(BIO_CUT)}
            startAt={enter === null ? null : enter + BIO_AT}
            pace={BIO_PACE}
          />
        </p>
      </div>

      {/* The figures (Figma 597:27338: at 262,300, three 180 wide, 32 apart):
          each a figure in Inter Semibold 48/60 over a line of grey 15/22. The
          figures spin in like slot reels once the bio is written. */}
      <ul
        className={`flex flex-wrap gap-x-8 gap-y-6 max-lg:order-3 lg:absolute lg:top-[20.833cqw] lg:flex-nowrap lg:gap-[2.222cqw] ${MAIN_LEFT}`}
      >
        {home.stats.map((stat, i) => (
          <li key={stat.figure} className="flex w-[150px] flex-col gap-1 lg:w-[12.5cqw] lg:gap-[0.278cqw]">
            <p className="font-sans text-[40px] leading-[1.25] font-semibold text-strong lg:text-[3.333cqw] lg:leading-[4.167cqw]">
              {enter === null ? (
                <span className="invisible">{stat.figure}</span>
              ) : (
                <GlyphLottery
                  text={stat.figure}
                  lineHeight={1.25}
                  accent="#321ae0"
                  delay={enter + FIGURES_AT + i * FIGURE_STEP}
                  hidden
                />
              )}
            </p>
            <p
              className={`font-sans text-[14px] leading-[1.467] font-normal text-[#6b6b6b] lg:text-[1.042cqw] lg:leading-[1.528cqw] ${STAT_CAPTION[i]}`}
            >
              <TypeOn text={stat.caption} at={FIGURES_AT + CAPTION_AFTER + i * FIGURE_STEP} step={14} />
            </p>
          </li>
        ))}
      </ul>

      {/* The founding line (Figma 597:27293 at 262,472), 35 above the name. */}
      <div
        className={`flex items-end max-lg:order-4 lg:absolute lg:bottom-[max(16.875cqw,calc(100%-35.208cqw))] ${MAIN_LEFT}`}
      >
        <div className={`${SMALL} flex flex-col gap-px`}>
          <p className="text-faint">
            <TypeOn text="Founded" at={600} />
          </p>
          <p className="text-strong">
            <TypeOn text={home.founded} at={700} step={25} />
          </p>
        </div>
      </div>

      {/* The name (Figma 467:27666): 1160.6 × 180.2 at 262,542, its foot 28
          above the frame's. On a phone it heads the page instead. It comes on
          like a neon sign once the page is clear, and is live under the
          cursor, letter by letter (WordmarkTech); the picture is what shows
          until the canvas has drawn. The shift slides it left, and the film
          hung off its right end comes in after it. */}
      <div
        className={`relative aspect-[1160.6/180.152] w-full max-lg:order-0 lg:absolute lg:bottom-[max(1.934cqw,calc(100%-50.149cqw))] lg:w-[80.597%] ${MAIN_LEFT}`}
        style={NAME_OVER}
      >
        <WordmarkTech igniteAt={enter === null ? null : enter + 300}>
          <Image src="/assets/home-wordmark.svg" alt={site.name} fill priority className="max-w-none" />
        </WordmarkTech>
        {/* Figma 543:36642: 231 × 176 with 9 corners, 16 past the name's
            right end and standing on its foot. At rest that is just off the
            right edge of the window. In it now, with no box of its own, the
            chibi in the beanie pulling faces (the same loop as the page
            hand-over), its head as wide as the sparkle-eyed face it replaced
            and centred on the box: the head's middle sits at 49.77% × 49.38%
            of the frame. */}
        <div className="absolute bottom-0 left-[101.413%] hidden h-[97.694%] w-[19.903%] lg:block">
          <div className="absolute top-1/2 left-1/2 aspect-[430/406] w-[104.6%] -translate-x-[49.77%] -translate-y-[49.38%]">
            <Image src="/assets/loading-face.webp" alt="" fill unoptimized className="object-contain" />
          </div>
        </div>
      </div>
    </>
  );
});

/** A column's list: a faint label over its items, each a link when it has somewhere to go. */
function List({
  label,
  items,
  at,
}: {
  label: string;
  items: (string | { label: string; href?: string })[];
  at: number;
}) {
  return (
    <div className="flex flex-col gap-2 lg:gap-[0.556cqw]">
      <p className={`${LIST} tracking-[0.02em] text-faint`}>
        <TypeOn text={label} at={at} />
      </p>
      <ul className={`${LIST} flex flex-col gap-px whitespace-nowrap text-strong`}>
        {items.map((item, i) => {
          const { label: text, href } = typeof item === "string" ? { label: item, href: undefined } : item;
          const typed = <TypeOn text={text} at={at + 100 + i * 70} step={22} />;
          return (
            <li key={text}>
              {href ? (
                <Link href={href} className="transition-colors duration-300 hover:text-navy">
                  {typed}
                </Link>
              ) : (
                typed
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
