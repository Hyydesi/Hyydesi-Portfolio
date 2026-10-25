"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useEffect, useState } from "react";
import { GhostType } from "@/components/GhostType";
import { LoopVideo } from "@/components/LoopVideo";
import { TypeOn } from "@/components/TypeOn";
import { WordmarkTech } from "@/components/WordmarkTech";
import { useIntroSettled } from "@/components/useIntroSettled";
import { home, site } from "@/data/site";

/**
 * Home (Figma 467:27524): the services, tools and media down the left; the
 * bio at the top with a small square portrait at the far right; the founding
 * line and the two calls; and across the foot, the name in navy, as wide as
 * everything right of the left column.
 *
 * It enters once the page is clear: every line of copy types itself on, the
 * portrait and the calls come up under a mask, and the name switches on
 * like a neon sign.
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

/** Figma's small caps: Inter Medium 11 down the left, Bold 14 by the calls. */
const LIST = "font-sans text-[12px] leading-normal font-medium uppercase lg:text-[0.764cqw]";
const SMALL =
  "font-sans text-[14px] leading-normal font-bold tracking-[0.02em] uppercase lg:text-[0.972cqw]";

/** Everything right of the left column starts here: 262 of 1440. */
const MAIN_LEFT = "lg:left-[18.194%]";

/**
 * The shift, at its end (Figma 543:36519): the left column 310 higher, the
 * name at 16 rather than 262. `--shift` runs 0 → 1.
 */
const COLUMN_UP = { transform: "translateY(calc(var(--shift, 0) * -21.528cqw))" };
const NAME_OVER = { transform: "translateX(calc(var(--shift, 0) * -17.083cqw))" };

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
      </div>
    </section>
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
          Figma ends it at y 723. */}
      <div
        className="flex flex-col gap-8 max-lg:order-6 max-md:hidden lg:absolute lg:bottom-[max(1.875cqw,calc(100%-50.208cqw))] lg:left-[1.111%] lg:w-[11.528%] lg:gap-[2.222cqw]"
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
        <p className="hidden font-sans text-[11px] leading-[15px] font-semibold text-faint uppercase lg:block lg:text-[0.764cqw] lg:leading-[1.042cqw]">
          <TypeOn text="(Scroll)" at={900} />
        </p>
      </div>

      {/* The portrait (Figma 468:27769): 207 × 283 at 1216,126, its right edge
          on the calls'. On a phone it comes under the name. */}
      <div
        className={`enter-mask relative aspect-[207/283] w-[140px] overflow-hidden max-lg:order-1 lg:absolute lg:top-[8.75cqw] lg:left-[84.444%] lg:w-[14.375cqw]`}
        style={{ ["--mask-at" as string]: "350ms" }}
      >
        <div className="enter-rise absolute inset-0">
          <Image
            src="/assets/home-portrait.png"
            alt="Hyydesi Phan, illustrated: a beanie and glasses, a green bomber over a grey hoodie, framing the view with both hands, on blue."
            fill
            priority
            sizes="(min-width: 64rem) 15vw, 140px"
            quality={90}
            className="object-cover"
          />
        </div>
      </div>

      {/* The bio (Figma 467:27557: 755 wide at 262,137). Unica77 Regular
          32/44, the About tag in its first line; Figma leaves room for the
          tag with a run of spaces, which an indent does without depending on
          the width of a space. */}
      <div className={`relative max-lg:order-2 lg:absolute lg:top-[9.514cqw] lg:w-[47.847cqw] ${MAIN_LEFT}`}>
        <p className="absolute top-[6px] left-0 flex w-[66px] justify-center bg-tag py-px lg:top-[0.573cqw] lg:w-[5.729cqw] lg:py-[0.095cqw]">
          <span className="font-sans text-[13px] leading-normal font-bold tracking-[0.02em] text-muted uppercase lg:text-[1.146cqw]">
            <TypeOn text="About" at={150} />
          </span>
        </p>
        <p className="font-text text-[24px] leading-[1.375] font-normal text-strong indent-[78px] lg:text-[2.222cqw] lg:leading-[3.056cqw] lg:indent-[6.667cqw]">
          {/* Written like an editor taking an AI completion (GhostType). */}
          <GhostType
            text={home.bio.slice(0, BIO_CUT)}
            completion={home.bio.slice(BIO_CUT)}
            startAt={enter === null ? null : enter + 200}
          />
        </p>
      </div>

      {/* The founding line and the two calls (Figma 467:27562: 1161 wide at
          262,472), 35 above the name. */}
      <div
        className={`flex items-end justify-between max-lg:order-3 max-md:flex-col max-md:items-stretch max-md:gap-6 lg:absolute lg:bottom-[max(16.875cqw,calc(100%-35.208cqw))] lg:w-[80.625%] ${MAIN_LEFT}`}
      >
        <div className={`${SMALL} flex flex-col gap-px`}>
          <p className="text-faint">
            <TypeOn text="Founded" at={600} />
          </p>
          <p className="text-strong">
            <TypeOn text={home.founded} at={700} step={25} />
          </p>
        </div>
        {/* Two calls side by side, 120 wide each with 8 between, 6 corners:
            the story on white, the booking on graphite. On a phone they take a row of their
            own under the founding, sharing its full width. */}
        <div className="flex gap-2 lg:gap-[0.556cqw]">
          <Link
            href="/info"
            className="enter-mask flex h-[35px] w-[120px] items-center justify-center rounded-[6px] bg-white px-3 transition-colors duration-300 hover:bg-graphite max-md:h-11 max-md:w-auto max-md:flex-1 lg:h-[2.431cqw] lg:w-[8.333cqw] lg:px-[0.833cqw] [&:hover_span]:text-sand"
            style={{ ["--mask-at" as string]: "650ms" }}
          >
            <span className={`${SMALL} block tracking-normal text-strong transition-colors duration-300`}>
              <TypeOn text="The story" at={750} />
            </span>
          </Link>
          <a
            href={site.booking}
            target="_blank"
            rel="noopener noreferrer"
            className="enter-mask flex h-[35px] w-[120px] items-center justify-center rounded-[6px] bg-graphite px-3 transition-colors duration-300 hover:bg-navy max-md:h-11 max-md:w-auto max-md:flex-1 lg:h-[2.431cqw] lg:w-[8.333cqw] lg:px-[0.833cqw]"
            style={{ ["--mask-at" as string]: "700ms" }}
          >
            <span className={`${SMALL} block tracking-normal text-white`}>
              <TypeOn text="Book a call" at={800} />
            </span>
          </a>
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
            right edge of the window. */}
        <div className="absolute bottom-0 left-[101.413%] hidden h-[97.694%] w-[19.903%] overflow-hidden rounded-[0.625cqw] bg-ink lg:block">
          <LoopVideo
            src="/home/run.mp4"
            poster="/home/run-poster.jpg"
            className="absolute inset-0 size-full object-cover"
          />
        </div>
      </div>
    </>
  );
});

function List({ label, items, at }: { label: string; items: string[]; at: number }) {
  return (
    <div className="flex flex-col gap-2 lg:gap-[0.556cqw]">
      <p className={`${LIST} tracking-[0.02em] text-faint`}>
        <TypeOn text={label} at={at} />
      </p>
      <ul className={`${LIST} flex flex-col gap-px whitespace-nowrap text-strong`}>
        {items.map((item, i) => (
          <li key={item}>
            <TypeOn text={item} at={at + 100 + i * 70} step={22} />
          </li>
        ))}
      </ul>
    </div>
  );
}
