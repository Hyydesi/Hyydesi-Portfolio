"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useEffect, useRef, useState } from "react";
import { TypeOn } from "@/components/TypeOn";
import { TypedLines } from "@/components/TypedLines";
import { useIntroSettled } from "@/components/useIntroSettled";
import { home, site } from "@/data/site";

/**
 * Home (Figma 272:28426): the portrait standing in a column of its own, the
 * services and contacts down the left, and the bio and the project list down
 * the right, split across the middle by a rule.
 *
 * It enters once the page is clear (Figma 273:29316 → 272:28426): the rules
 * are there as the page rises, then the portrait comes up under a mask and
 * every line of copy types itself on.
 *
 * Scrolled, it runs sideways (Figma 273:28925): the copy leaves to the left at
 * a pace and the portrait trails it at a fraction of that, so it is left
 * standing alone at the left edge before it goes too. `shift` is that run,
 * 0 → 1, driven by HomeNarrative from the pinned track.
 *
 * Across the width everything is a share of the 1440 frame and type is in
 * `cqw`, like the rest of the home stage. Down the height it fills the window
 * rather than a 750 frame: it starts under the nav, which is sized in pixels,
 * and the portrait runs to the bottom edge whatever the window's height.
 *
 * Below `lg` it stacks in flow and does not run sideways.
 */

/** Figma x 261 and 363 wide, as shares of the 1440 frame. */
export const PORTRAIT_LEFT = 18.125;
const PORTRAIT_WIDTH = 25.208;
/**
 * How far each layer travels over the run, in `cqw`. The portrait goes from
 * its place to just past the left edge. The copy is timed so that it has
 * cleared the frame — its right edge sits at 1417 — at the moment the
 * portrait reaches the left edge, which is Figma's 273:28925: that fixes its
 * speed against the portrait's, and it simply keeps going after that.
 */
export const PORTRAIT_TRAVEL = PORTRAIT_LEFT + PORTRAIT_WIDTH;
const COPY_TRAVEL = PORTRAIT_TRAVEL * (100 / PORTRAIT_LEFT);
/**
 * The copy, and the two labels on the portrait with it, fade out over the
 * first stretch of the run, so the portrait is what the reader follows
 * sideways rather than a page of text sliding past.
 */
const COPY_FADE = 0.12;
/**
 * The parallax inside the portrait: the blue ground runs with the frame, and
 * the figure on it lags behind by this share of the frame's travel — it moves
 * at a little over half the frame's speed.
 *
 * It can lag that far without being enlarged because of how the picture is
 * cut: its left edge is clear, and the figure's left side is drawn outline,
 * so lagging just opens up more blue beside it. The one hard cut is down the
 * right edge, and lagging only takes that further out of the frame.
 */
const DRIFT = 0.45;

/**
 * Where the entrance starts counting from, in ms after the page is clear. Under
 * the intro that is the moment the page starts to rise, so the portrait waits
 * until the page is nearly home; arriving from another page there is nothing
 * to wait for.
 */
const AFTER_INTRO = 700;
const AFTER_NAVIGATION = 150;
/**
 * The portrait follows the copy in rather than leading it: the first lines are
 * already typing when its mask starts to open. The labels on it keep their
 * places behind it.
 */
const PORTRAIT_AT = 350;

/** Figma's two small caps sizes: 12 for the lists, 14 for the rest. */
const LABEL = "font-sans text-[12px] leading-normal font-bold uppercase lg:text-[0.833cqw]";
/**
 * The lists down the left, a size under Figma's 12: at Figma's own the upper
 * pair runs 300 tall, and in a window much under 800 high that reaches the
 * rule across the middle.
 */
const LIST = "font-sans text-[11px] leading-normal font-bold uppercase lg:text-[0.764cqw]";
const SMALL =
  "font-sans text-[14px] leading-normal font-bold tracking-[0.02em] uppercase lg:text-[0.972cqw]";

export function HomeHero({ shift = 0, ruleOut = 0 }: { shift?: number; ruleOut?: number }) {
  const enter = useEnter();
  // Eased out, so the copy is mostly gone within the first few steps.
  const copyShown = (1 - Math.min(1, shift / COPY_FADE)) ** 2;

  return (
    <section
      id="home"
      data-typing={enter === null ? undefined : ""}
      className="relative flex w-full flex-col gap-12 px-4 pt-[150px] pb-16 lg:block lg:h-screen lg:overflow-hidden lg:p-0 lg:[container-type:inline-size]"
      style={{ ["--enter" as string]: `${enter ?? 0}ms` }}
    >
      {/* The nav's own bottom rule (Figma draws it on the Navigation
          instance). It belongs to this page rather than the nav, which is
          bare everywhere else, and it goes as the About copy comes in. */}
      <div
        aria-hidden
        className="absolute inset-x-0 top-[126px] hidden h-px bg-rule lg:block"
        style={{ opacity: 1 - ruleOut }}
      />

      <div
        className="max-lg:contents lg:absolute lg:inset-x-0 lg:top-[127px] lg:bottom-0"
        style={{
          transform: `translateX(${-shift * COPY_TRAVEL}cqw)`,
          opacity: copyShown,
          pointerEvents: copyShown < 1 ? "none" : undefined,
        }}
      >
        <Copy />
      </div>

      <div
        className="relative aspect-[363/560] w-full max-lg:order-first lg:absolute lg:top-[127px] lg:bottom-0 lg:left-[var(--left)] lg:w-[var(--width)] lg:aspect-auto"
        style={{
          ["--left" as string]: `${PORTRAIT_LEFT}%`,
          ["--width" as string]: `${PORTRAIT_WIDTH}%`,
          transform: `translateX(${-shift * PORTRAIT_TRAVEL}cqw)`,
          ["--drift" as string]: shift,
        }}
      >
        <Portrait />
      </div>

      {/* The two labels over the portrait travel and fade with the copy,
          not the picture, so they are gone before it is (Figma 273:28925 has
          the portrait on its own). */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 hidden lg:block"
        style={{ transform: `translateX(${-shift * COPY_TRAVEL}cqw)`, opacity: copyShown }}
      >
        <Tags />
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
 * Everything but the portrait. Memoised: the run re-renders the hero on every
 * scroll frame, and this is a thousand characters of spans that never change.
 */
const Copy = memo(function Copy() {
  return (
    <>
      <div aria-hidden className="absolute inset-x-0 top-1/2 hidden h-px bg-rule lg:block" />

      {/* Left, upper half — hung from the bottom rather than the top, so its
          last line sits level with the foot of Book a call across the page
          and it grows upward, away from the rule, however short the window. */}
      <div className="flex flex-col gap-10 max-lg:order-4 lg:absolute lg:bottom-[calc(50%+1.736cqw)] lg:left-[1.111%] lg:w-[11.528%] lg:gap-[2.778cqw]">
        <List label="Services" items={home.services} at={150} />
        <List label="Main tools" items={home.tools} at={550} />
      </div>

      {/* Left, lower half: the contacts, and the scroll cue at the foot. */}
      <div className="flex flex-col gap-8 max-lg:order-5 lg:absolute lg:bottom-[0.764cqw] lg:left-[1.111%] lg:w-[11.528%] lg:gap-[2.222cqw]">
        <div className="flex flex-col gap-2 lg:gap-[0.556cqw]">
          <p className={`${LIST} tracking-[0.02em] text-faint`}>
            <TypeOn text="Contact" at={300} />
          </p>
          <ul className={`${LIST} flex flex-col gap-px text-strong`}>
            {home.contact.map((item, i) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  className="transition-colors duration-300 hover:text-navy"
                >
                  <Cycling text={item.label} at={400 + i * 60} step={24} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="hidden font-sans text-[14px] leading-[15px] font-bold text-faint uppercase lg:block lg:text-[0.972cqw] lg:leading-[1.042cqw]">
          <TypeOn text="(Scroll)" at={900} />
        </p>
      </div>

      {/* Right, upper half: the bio over the founded line and the call. */}
      <div className="flex flex-col gap-8 max-lg:order-2 lg:absolute lg:top-[1.875cqw] lg:bottom-[calc(50%+1.736cqw)] lg:left-[47.778%] lg:w-[50.625%] lg:justify-between lg:gap-0">
        <div className="relative">
          <p className="absolute top-0 left-0 flex w-[60px] justify-center bg-tag py-px lg:w-[4.167cqw]">
            <span className={`${LABEL} tracking-[0.02em] text-muted`}>
              <TypeOn text="About" at={150} />
            </span>
          </p>
          {/* Figma leaves room for the tag with a run of spaces; an indent
              does the same without depending on the width of a space. */}
          <p className="font-sans text-[24px] leading-[1.04] font-semibold text-black indent-[76px] lg:w-[95.62%] lg:text-[2.222cqw] lg:leading-[2.292cqw] lg:indent-[7.778cqw]">
            <TypeOn text={home.bio.before} at={200} step={9} />
            <TypeOn
              text={home.bio.studio}
              at={200 + home.bio.before.length * 9}
              step={9}
            />
            <TypeOn
              text={home.bio.after}
              at={200 + (home.bio.before.length + home.bio.studio.length) * 9}
              step={9}
            />
          </p>
        </div>

        <div className="flex items-end justify-between">
          <div className={`${SMALL} flex flex-col gap-px`}>
            <p className="text-faint">
              <TypeOn text="Founded" at={600} />
            </p>
            <p className="text-strong">
              <TypeOn text={home.founded} at={700} step={25} />
            </p>
          </div>
          <a
            href={`mailto:${site.email}`}
            className="enter-mask bg-navy px-3 py-2 transition-colors duration-300 hover:bg-ink lg:px-[0.833cqw] lg:py-[0.556cqw]"
            style={{ ["--mask-at" as string]: "700ms" }}
          >
            <span className={`${SMALL} block tracking-normal text-white`}>
              <TypeOn text="Book a call" at={800} />
            </span>
          </a>
        </div>
      </div>

      {/* Right, lower half: the project list and the way through to /work. */}
      <div className="flex flex-col gap-8 max-lg:order-3 lg:absolute lg:top-[calc(50%+2.431cqw)] lg:bottom-[0.764cqw] lg:left-[47.778%] lg:w-[50.625%] lg:justify-between lg:gap-0">
        <Projects />

        <div className="flex items-center justify-between">
          <span className="enter-mask relative block size-5 lg:size-[1.389cqw]" style={{ ["--mask-at" as string]: "1100ms" }}>
            <Image
              src="/assets/home-arrow-right.gif"
              alt=""
              fill
              sizes="20px"
              unoptimized
              className="object-cover"
            />
          </span>
          <Link
            href="/work"
            className={`${SMALL} leading-[15px] tracking-normal text-strong underline decoration-from-font underline-offset-auto transition-colors duration-300 hover:text-navy lg:leading-[1.042cqw]`}
          >
            <TypeOn text="View all works" at={1100} />
          </Link>
        </div>
      </div>
    </>
  );
});

/**
 * A stable offset per entry, so the entries find their own beat rather than
 * one column flashing in unison. Taken from the text rather than
 * `Math.random`, which would differ between the server and client renders.
 */
function offsetFor(text: string) {
  let hash = 0;
  for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) % 6007;
  return hash;
}

/**
 * A list entry that types on with the rest of the page and then carries on
 * typing and clearing itself, the way the About rails do. Each starts from a
 * scattered offset, and a cycle runs as long as its entry, so the entries
 * drift further apart the longer they run instead of falling back into step.
 *
 * It runs a little slower than the rails, and stops written out while the
 * pointer is on it, so an entry can be read — or a contact clicked — whole.
 *
 * It hands over when its own last character has landed: the type-on is all
 * CSS, so that moment is its last animation ending.
 */
const LIST_PACE = 1.6;

function Cycling({ text, at, step }: { text: string; at: number; step: number }) {
  const [cycling, setCycling] = useState(false);
  const [held, setHeld] = useState(false);
  if (cycling) {
    return (
      <span
        className="block"
        onPointerEnter={() => setHeld(true)}
        onPointerLeave={() => setHeld(false)}
      >
        <TypedLines
          lines={[text]}
          delay={offsetFor(text)}
          startFull
          pace={LIST_PACE}
          paused={held}
        />
      </span>
    );
  }
  return (
    <span
      onAnimationEnd={(e) => {
        const char = e.target as HTMLElement;
        if (char.classList.contains("type-char") && !char.nextElementSibling) setCycling(true);
      }}
    >
      <TypeOn text={text} at={at} step={step} />
    </span>
  );
}

function List({ label, items, at }: { label: string; items: string[]; at: number }) {
  return (
    <div className="flex flex-col gap-2 lg:gap-[0.556cqw]">
      <p className={`${LIST} tracking-[0.02em] text-faint`}>
        <TypeOn text={label} at={at} />
      </p>
      <ul className={`${LIST} flex flex-col gap-px whitespace-nowrap text-strong`}>
        {items.map((item, i) => (
          <li key={item}>
            <Cycling text={item} at={at + 100 + i * 70} step={22} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The list's highlight steps down it a row at a time and wraps back to the
 * top. It starts once the rows have typed on.
 */
const LIST_START_MS = 2400;
const LIST_STEP_MS = 1200;

/**
 * The project list (Figma 273:28726). One row at a time is lifted onto white
 * in full ink — the state Figma draws on NewPay — and the lift runs down the
 * list on its own. Pointing at a row holds it there; leaving picks the run up
 * again from that row. The projects with a page of their own open it.
 */
function Projects() {
  const settled = useIntroSettled();
  const [active, setActive] = useState(-1);
  const [pointed, setPointed] = useState<number | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!settled || pointed !== null) return;
    // Someone who has asked for less movement gets the list standing still.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timer = 0;
    const step = () => {
      started.current = true;
      setActive((row) => (row + 1) % home.projects.length);
      timer = window.setTimeout(step, LIST_STEP_MS);
    };
    timer = window.setTimeout(step, started.current ? LIST_STEP_MS : LIST_START_MS);
    return () => window.clearTimeout(timer);
  }, [settled, pointed]);

  const lit = pointed ?? active;
  const cols = {
    no: "w-8 shrink-0 lg:w-[2.778cqw]",
    name: "w-[120px] shrink-0 lg:w-[9.722cqw]",
    group: "flex items-center gap-4 lg:w-[13.889cqw] lg:gap-[1.667cqw]",
    tags: "hidden sm:block lg:w-[26.389cqw]",
    year: "w-[52px] text-right lg:w-[3.611cqw]",
  };
  const row = "flex items-start justify-between px-2 lg:px-[0.556cqw]";

  return (
    <div className={`${SMALL} flex flex-col gap-5 lg:gap-[1.389cqw]`}>
      <div className={`${row} text-faint`}>
        <div className={cols.group}>
          <p className={cols.no}>
            <TypeOn text="No" at={400} step={20} />
          </p>
          <p className={cols.name}>
            <TypeOn text="Name" at={400} step={20} />
          </p>
        </div>
        <p className={cols.tags}>
          <TypeOn text="#hashtag" at={400} step={20} />
        </p>
        <p className={cols.year}>
          <TypeOn text="Year" at={400} step={20} />
        </p>
      </div>

      <ul className="flex flex-col gap-1.5 lg:gap-[0.417cqw]">
        {home.projects.map((project, i) => {
          const at = 500 + i * 70;
          const cells = (
            <>
              <div className={cols.group}>
                <p className={cols.no}>
                  <TypeOn text={project.no} at={at} step={12} />
                </p>
                <p className={cols.name}>
                  <TypeOn text={project.name} at={at} step={12} />
                </p>
              </div>
              <p className={cols.tags}>
                <TypeOn text={project.hashtags} at={at} step={12} />
              </p>
              <p className={cols.year}>
                <TypeOn text={project.year} at={at} step={12} />
              </p>
            </>
          );
          const look = `${row} transition-colors duration-300 ${
            i === lit ? "bg-white text-strong" : "text-faint"
          }`;

          return (
            <li
              key={project.no}
              onPointerEnter={() => setPointed(i)}
              onPointerLeave={() => {
                started.current = true;
                setActive(i);
                setPointed(null);
              }}
            >
              {project.slug ? (
                <Link href={`/work/${project.slug}`} className={look}>
                  {cells}
                </Link>
              ) : (
                <div className={look}>{cells}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * The portrait on its blue ground (Figma 143:8965 over 273:28766), cropped to
 * its column. The ground rises with the picture, so the mask opens onto both.
 */
const Portrait = memo(function Portrait() {
  return (
    <div
      className="enter-mask absolute inset-0 overflow-hidden"
      style={{ ["--mask-at" as string]: `${PORTRAIT_AT}ms` }}
    >
      <div className="enter-rise absolute inset-0 bg-azure">
        {/* `--drift` is the run, set on the frame, which keeps this
            memoised. */}
        <div
          className="absolute inset-0 will-change-transform"
          style={{
            transform: `translateX(calc(var(--drift, 0) * ${PORTRAIT_TRAVEL * DRIFT}cqw))`,
          }}
        >
          <Image
            src="/assets/home-portrait.png"
            alt="Hyydesi Phan, illustrated: a hooded figure in a blue cap, a bunch of flowers over the mouth, holding both hands out."
            fill
            priority
            // The frame is taller than the picture's own shape, so the picture
          // is sized by the frame's height and cropped at the sides: the width
          // it is drawn at follows the window's height, not its width.
          sizes="(min-width: 64rem) 90vh, 100vw"
          quality={90}
            className="object-cover"
          />
        </div>
      </div>
      <div className="absolute bottom-6 left-4 lg:hidden">
        <Tags />
      </div>
    </div>
  );
});

/**
 * "Product Designer" on navy, tipped up, over the name lettered on graphite
 * (Figma 272:28583 over 272:28582). Placed on the frame at `lg`, and stacked in
 * the corner of the portrait below it.
 *
 * Figma sets the role in Tusker Grotesk, which the site doesn't carry; the
 * display face stands in, sized down to take roughly the same width.
 */
const Tags = memo(function Tags() {
  return (
    <>
      <div
        className="enter-mask relative w-[240px] -rotate-[0.28deg] bg-graphite p-2 lg:absolute lg:bottom-[6.48cqw] lg:left-[14.363%] lg:w-[19.514cqw] lg:p-[0.694cqw]"
        style={{ ["--mask-at" as string]: `${PORTRAIT_AT + 450}ms` }}
      >
        <span className="relative block aspect-[261/51] w-full">
          <Image src="/assets/home-name-tag.svg" alt="" fill sizes="270px" className="max-w-none" />
        </span>
      </div>
      <p
        className="enter-mask absolute -top-9 left-0 rotate-[8.45deg] bg-navy p-2 font-display text-[18px] leading-none text-white lg:top-auto lg:bottom-[11.39cqw] lg:left-[13.97%] lg:p-[0.694cqw] lg:text-[1.389cqw]"
        style={{ ["--mask-at" as string]: `${PORTRAIT_AT + 600}ms` }}
      >
        {home.role}
      </p>
    </>
  );
});
