"use client";

import Image from "next/image";
import Link from "next/link";
import { memo, useEffect, useRef, useState } from "react";
import { TypeOn } from "@/components/TypeOn";
import { TypedLines } from "@/components/TypedLines";
import { useIntroSettled } from "@/components/useIntroSettled";
import { home, site } from "@/data/site";

/**
 * Home (Figma 283:29567): the illustration in its turning ring, the services
 * and media down the left, and the bio and the project list down the right.
 *
 * It enters once the page is clear (Figma 273:29316 → 283:29567): the
 * illustration comes up under a mask and every line of copy types itself on.
 *
 * Scrolled, the page goes up the way a page does, while the illustration
 * stays: it shrinks a little and drifts up beside the left rail, and holds
 * there for the About act (Figma 273:28925). `lift` is the copy's climb and `settle` the
 * illustration's move, both 0 → 1, driven by HomeNarrative from the pinned
 * track.
 *
 * Across the width everything is a share of the 1440 frame and type is in
 * `cqw`, like the rest of the home stage. Down the height the top of the page
 * is placed from the top, and the two rows at the foot from the bottom, but
 * never lower than Figma draws them: a tall window leaves room under the
 * page rather than stretching it apart.
 *
 * Below `lg` it stacks in flow and nothing moves.
 */

/**
 * The illustration's two boxes in the 1440 frame: 440 square at (209, 163) on
 * the home frame, 268 square at (206, 152) once settled (Figma 289:30234),
 * between the left rail and the copy.
 */
const ILLO = { left: 209, top: 163, size: 440 };
const ILLO_SETTLED = { left: 206, top: 152, size: 268 };
const cqw = (px: number) => (px / 1440) * 100;

/**
 * Where the entrance starts counting from, in ms after the page is clear. Under
 * the intro that is the moment the page starts to rise, so the illustration
 * waits until the page is nearly home; arriving from another page there is
 * nothing to wait for.
 */
const AFTER_INTRO = 700;
const AFTER_NAVIGATION = 150;
/**
 * The illustration follows the copy in rather than leading it: the first
 * lines are already typing when its mask starts to open.
 */
const ILLO_AT = 350;

/** Figma's small caps: Inter Medium 12 down the left, Bold 12 and 14 on the right. */
const LIST = "font-sans text-[12px] leading-normal font-medium uppercase lg:text-[0.833cqw]";
const LABEL = "font-sans text-[12px] leading-normal font-bold uppercase lg:text-[0.833cqw]";
const SMALL =
  "font-sans text-[14px] leading-normal font-bold tracking-[0.02em] uppercase lg:text-[0.972cqw]";

export function HomeHero({
  lift = 0,
  settle = 0,
  fade = 1,
}: {
  lift?: number;
  settle?: number;
  /** The illustration's opacity, for handing the stage over to the works. */
  fade?: number;
}) {
  const enter = useEnter();
  // Eased in and out, so the illustration drifts off its place and lands in
  // its place beside the rail rather than setting off and stopping at a pace.
  const e = settle < 0.5 ? 2 * settle * settle : 1 - (-2 * settle + 2) ** 2 / 2;

  return (
    <section
      id="home"
      data-typing={enter === null ? undefined : ""}
      className="relative flex w-full flex-col gap-12 px-4 pt-[150px] pb-16 lg:block lg:h-screen lg:overflow-hidden lg:p-0 lg:[container-type:inline-size]"
      style={{ ["--enter" as string]: `${enter ?? 0}ms` }}
    >
      <div
        className="max-lg:contents lg:absolute lg:inset-0"
        style={{ transform: lift ? `translateY(${-lift * 100}vh)` : undefined }}
      >
        <Copy />
      </div>

      {/* Sized and placed as the home frame draws it; the move up beside the
          rail is a transform on top, so nothing reflows while it runs. */}
      <div
        className="relative mx-auto aspect-square w-full max-w-[440px] max-lg:order-first lg:absolute lg:mx-0 lg:max-w-none lg:origin-top-left lg:left-[var(--left)] lg:top-[var(--top)] lg:w-[var(--size)]"
        style={{
          ["--left" as string]: `${cqw(ILLO.left)}%`,
          ["--top" as string]: `${cqw(ILLO.top)}cqw`,
          ["--size" as string]: `${cqw(ILLO.size)}cqw`,
          transform: e
            ? `translate(${e * cqw(ILLO_SETTLED.left - ILLO.left)}cqw, ${
                e * cqw(ILLO_SETTLED.top - ILLO.top)
              }cqw) scale(${1 - e * (1 - ILLO_SETTLED.size / ILLO.size)})`
            : undefined,
          opacity: fade,
        }}
      >
        <Illustration />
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
 * Everything but the illustration. Memoised: the lift re-renders the hero on
 * every scroll frame, and this is a thousand characters of spans that never
 * change.
 */
const Copy = memo(function Copy() {
  return (
    <>
      {/* Left, top: services and tools (Figma y 155). */}
      <div className="flex flex-col gap-10 max-lg:order-4 lg:absolute lg:top-[10.764cqw] lg:left-[1.111%] lg:w-[11.528%] lg:gap-[4.167cqw]">
        <List label="Services" items={home.services} at={150} />
        <List label="Main tools" items={home.tools} at={550} />
      </div>

      {/* Left, foot: the media links, and the scroll cue under them. Figma
          ends it at y 723. */}
      <div className="flex flex-col gap-8 max-lg:order-5 lg:absolute lg:bottom-[max(1.875cqw,calc(100%-50.208cqw))] lg:left-[1.111%] lg:w-[11.528%] lg:gap-[2.222cqw]">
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
                  <Cycling text={item.label} at={400 + i * 60} step={24} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="hidden font-sans text-[14px] leading-[15px] font-semibold text-faint uppercase lg:block lg:text-[0.972cqw] lg:leading-[1.042cqw]">
          <TypeOn text="(Scroll)" at={900} />
        </p>
      </div>

      {/* Right, top: the bio over the founded line and the call (Figma y 110,
          260 tall). */}
      <div className="flex flex-col gap-8 max-lg:order-2 lg:absolute lg:top-[7.639cqw] lg:left-[52.639%] lg:h-[18.056cqw] lg:w-[45%] lg:justify-between lg:gap-0">
        <div className="relative">
          <p className="absolute top-0 left-0 flex w-[60px] justify-center bg-tag py-px lg:w-[4.167cqw]">
            <span className={`${LABEL} tracking-[0.02em] text-muted`}>
              <TypeOn text="About" at={150} />
            </span>
          </p>
          {/* Figma leaves room for the tag with a run of spaces; an indent
              does the same without depending on the width of a space. */}
          <p className="font-sans text-[24px] leading-[1.04] font-semibold text-black indent-[76px] lg:text-[2.222cqw] lg:leading-[2.292cqw] lg:indent-[7.778cqw]">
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

      {/* Right: the project list (Figma y 424)… */}
      <div className="max-lg:order-3 lg:absolute lg:top-[29.444cqw] lg:left-[52.639%] lg:w-[45%]">
        <Projects />
      </div>

      {/* …and at the foot, the way through to /work (Figma ends it at y 721). */}
      <div className="flex items-center justify-between max-lg:order-3 lg:absolute lg:bottom-[max(2.014cqw,calc(100%-50.069cqw))] lg:left-[52.639%] lg:w-[45%]">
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
 * The project list (Figma 283:29660). One row at a time is lifted onto white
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
    <div className={`${LABEL} flex flex-col gap-5 tracking-[0.02em] lg:gap-[1.389cqw]`}>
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
 * The illustration (Figma 289:30230): the figure standing in a ring of ticks
 * that turns slowly behind it. The mask opens on both together.
 */
const Illustration = memo(function Illustration() {
  return (
    <div
      className="enter-mask absolute inset-0"
      style={{ ["--mask-at" as string]: `${ILLO_AT}ms` }}
    >
      <div className="enter-rise absolute inset-0">
        <div className="home-ring absolute inset-0">
          <Image
            src="/assets/home-ring.png"
            alt=""
            fill
            priority
            sizes="(min-width: 64rem) 31vw, 440px"
            className="max-w-none"
          />
        </div>
        {/* 371 × 426 inside the 440 ring, 7 down from its top. */}
        <div className="absolute top-[1.591%] left-1/2 h-[96.818%] w-[84.318%] -translate-x-1/2">
          <Image
            src="/assets/home-illustration.png"
            alt="Hyydesi Phan, illustrated: a figure in a red-brimmed cap, green hair falling over one eye, smoke curling off a cigarette."
            fill
            priority
            sizes="(min-width: 64rem) 26vw, 371px"
            quality={90}
            className="object-cover"
          />
        </div>
      </div>
    </div>
  );
});
