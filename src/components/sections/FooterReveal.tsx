"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { STAGE } from "@/components/stage";
import { FooterLettering } from "@/components/FooterLettering";
import { footer, site } from "@/data/site";

/**
 * Home-Footer (Figma 198:19599 → 150:10530), opened the way the contact
 * window on artemartemartem.com opens — measured off the running site.
 *
 * There the footer sits behind a clip rectangle held in the middle of the
 * screen. It is a small rounded pill while its section rides up into view, and
 * the moment the section reaches the top of the screen it starts to grow:
 *
 * - it scales up evenly, keeping the pill's own proportions, until it is as
 *   wide as the screen — but its height is capped at the screen's. The pill is
 *   taller than it is wide and the screen the other way round, so the height
 *   hits the cap early and the window stands full-height while it is still
 *   narrow, then carries on opening sideways alone;
 * - the corners square off in step with the width;
 * - the growth is linear in scroll and done 0.71 of a screen after it starts.
 *
 * Nothing waits for it. The footer's content scrolls up through the opening
 * window at the speed of the page the whole time, so the heading is already
 * climbing in from the bottom while the sides are still coming out, and comes
 * into focus as it rises. It keeps going until the frame's bottom bar lands on
 * the bottom of the screen, which is where the page ends.
 *
 * Below `lg` it opens the same way, from a pill of the same size, but the
 * window grows to the screen's width and height together, and what scrolls up
 * through it is the footer stacked for a phone, or set out for a tablet: the
 * contacts abreast, the lettering low, and the bottom bar in one row.
 */

/** Scroll, as a share of the screen's height, over which the window opens. */
const OPEN_VH = 0.71;

/** The pill, in `cqw`: 120×180 on the 1440 stage, rounded right off. */
const PILL_W_CQW = 8.333;
const PILL_H_CQW = 12.5;

/**
 * The frame is 1057 tall on the 1440 stage in Figma — taller than most
 * windows — and here 117 more, for "Book a call" under the heading and a
 * little air between the contacts and the lettering, which is held to the
 * bottom and would otherwise run over Telegram.
 */
const FRAME_CQW = 81.528;
/** Where the heading block starts in it: 155 down. */
const TITLE_TOP_CQW = 10.764;

/**
 * How much of the screen, from the bottom edge up, the heading climbs through
 * while it comes into focus. On the reference it is still soft entering the
 * lower half and sharp by the middle.
 */
const TITLE_SPAN = 0.55;
/** How soft a word is before it comes into focus — artem's own 0.3em, a touch more. */
const BLUR_EM = 0.4;

/** Below `lg`: the pill in px, the window growing to the screen both ways. */
const PILL_W_PX = 120;
const PILL_H_PX = 180;
/** Where the heading starts in the phone's frame (its `pt-32`). */
const TITLE_TOP_PX = 128;

/** The nav goes white once the window's top edge is this close to the top. */
const NAV_CLEAR_PX = 24;

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/** The window's width and height at `open`, in `cqw`, before the height cap. */
function windowSize(open: number) {
  const w = mix(PILL_W_CQW, 100, open);
  return { w, h: w * (PILL_H_CQW / PILL_W_CQW) };
}

/** Spreads `t` across `count` items so each starts a little after the last. */
function stagger(t: number, index: number, count: number) {
  const lead = 0.5; // share of the run given over to the stagger
  const start = (index / count) * lead;
  return clamp01((t - start) / (1 - lead));
}

/** How far past the top of the screen the section is, and the sizes that turns into. */
type View = { scrolled: number; vh: number; width: number; wide: boolean; phoneH: number };

export function FooterReveal() {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ scrolled: 0, vh: 0, width: 0, wide: true, phoneH: 0 });

  useEffect(() => {
    const track = trackRef.current;
    const stageEl = stageRef.current;
    const phone = phoneRef.current;
    if (!track || !stageEl || !phone) return;

    // Matches the `lg` breakpoint the pinned stage is gated on.
    const stage = window.matchMedia(STAGE);
    const root = document.documentElement;
    let frame = 0;

    const read = () => {
      frame = 0;
      // The stage's own size: its width is what `cqw` is measured against —
      // the window's, less the scrollbar — and its height the screen's as CSS
      // has it, which on a phone is not always the window's.
      const vh = stageEl.clientHeight || window.innerHeight;
      const width = stageEl.clientWidth;
      const wide = stage.matches;
      const top = track.getBoundingClientRect().top;
      setView({ scrolled: -top, vh, width, wide, phoneH: phone.offsetHeight });
      const open = clamp01(-top / (OPEN_VH * vh));
      const h = wide ? (windowSize(open).h / 100) * width : mix(PILL_H_PX, vh, open);
      const edge = Math.max(0, (vh - h) / 2);
      const light = top <= 0 && edge <= NAV_CLEAR_PX;
      // The nav reads this to turn white over the navy — see globals.css.
      if (light) root.dataset.navTone = "light";
      else delete root.dataset.navTone;
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };

    read();
    // The phone's frame is as tall as what it holds.
    const resize = new ResizeObserver(onScroll);
    resize.observe(phone);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    stage.addEventListener("change", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      stage.removeEventListener("change", onScroll);
      delete root.dataset.navTone;
    };
  }, []);

  const { scrolled, vh, width, wide, phoneH } = view;
  const measured = vh > 0;
  const cqw = (n: number) => (n / 100) * width;

  const open = measured ? clamp01(scrolled / (OPEN_VH * vh)) : 0;
  const { w, h } = windowSize(open);

  // The frame climbs with the page from the moment the section pins, and stops
  // once its bottom edge is on the bottom of the screen.
  const frameHeight = Math.max(cqw(FRAME_CQW), vh);
  const rise = Math.min(Math.max(scrolled, 0), frameHeight);

  const titleTop = vh - rise + cqw(TITLE_TOP_CQW);
  const titleIn = measured ? clamp01((vh - titleTop) / (TITLE_SPAN * vh)) : 0;

  // The same on a phone, in px: the frame is as tall as it needs to be.
  const phoneRise = Math.min(Math.max(scrolled, 0), Math.max(phoneH, vh));
  const phoneTitleIn = measured
    ? clamp01((phoneRise - TITLE_TOP_PX) / (TITLE_SPAN * vh))
    : 0;

  const clipPath =
    wide || !measured
      ? [
          "inset(",
          `max(0px, calc((100% - ${h}cqw) / 2))`,
          `calc((100% - ${w}cqw) / 2)`,
          `round ${(1 - open) * (PILL_W_CQW / 2)}cqw)`,
        ].join(" ")
      : `inset(${(vh - mix(PILL_H_PX, vh, open)) / 2}px ${(width - mix(PILL_W_PX, width, open)) / 2}px round ${(1 - open) * (PILL_W_PX / 2)}px)`;

  return (
    <section id="contact" aria-label="Contact">
      {/* One screen for the stage itself, and the frame's height to scroll
          through it. */}
      <div
        ref={trackRef}
        className="relative h-[calc(100vh+max(var(--phone-h),100vh))] lg:h-[calc(100vh+max(81.528cqw,100vh))]"
        style={{ "--phone-h": `${phoneH}px` } as CSSProperties}
      >
        <div
          ref={stageRef}
          className="sticky top-0 h-screen overflow-hidden [container-type:inline-size]"
        >
          {/* The window. Percentages in `inset()` are of this box, so it stays
              centred on the screen; the `max()` is the height cap. */}
          <div
            className="absolute inset-0 overflow-hidden bg-navy text-white"
            style={{ clipPath }}
          >
            {/* The frame starts a full screen down — out of sight until the
                section pins — and climbs from there. It is never shorter than
                the screen, so the bottom bar always ends on the bottom edge. */}
            <div
              className="absolute inset-x-0 top-0 hidden lg:block"
              style={{
                height: `max(${FRAME_CQW}cqw, 100vh)`,
                transform: `translateY(calc(100vh - ${rise}px))`,
              }}
            >
              <div className="absolute top-[10.764cqw] left-1/2 flex w-[63.125%] -translate-x-1/2 flex-col items-center gap-[2.778cqw]">
                <h2 className="text-center font-display text-[5.556cqw] leading-[4.722cqw]">
                  <Heading titleIn={titleIn} />
                </h2>

                {/* Comes up as the heading's last words land. */}
                <BookCall
                  className="h-[3.333cqw] gap-[0.556cqw] px-[1.667cqw] text-[1.25cqw]"
                  style={{ opacity: clamp01(titleIn * 1.5 - 0.5) }}
                />

                <div className="flex w-[25.417cqw] flex-col gap-[1.667cqw]">
                  {footer.contacts.map((contact) => (
                    <Contact
                      key={contact.label}
                      {...contact}
                      className="gap-0"
                      labelClassName="text-[1.389cqw] tracking-[0.028cqw]"
                      valueClassName="text-[1.667cqw] tracking-[0.033cqw] whitespace-nowrap"
                    />
                  ))}
                </div>
              </div>

              {/* Where Figma 197:19592 sat — 1483 wide, hanging 24 off the
                  left edge, its foot 111 up — now the brush strokes that
                  replace it, as wide again and a touch taller for their
                  proportions. They write themselves on as they come into
                  view. */}
              <FooterLettering
                label={footer.lettering}
                className="absolute bottom-[7.708cqw] left-[-1.667cqw] h-[20.686cqw] w-[102.986cqw] text-white"
              />

              <BottomBar className="absolute inset-x-0 bottom-0 p-[1.667cqw] text-[1.111cqw]" />
            </div>

            {/* The phone's frame: the footer stacked, starting a screen
                down and climbing through the window with the page. */}
            <div
              ref={phoneRef}
              className="absolute inset-x-0 top-0 flex min-h-screen flex-col px-4 pt-32 pb-6 tab:px-6 lg:hidden"
              style={{ transform: measured ? `translateY(${vh - phoneRise}px)` : "translateY(100vh)" }}
            >
              <h2 className="text-center font-display text-[clamp(28px,10vw,40px)] leading-[0.95] tab:mx-auto tab:max-w-[9.5em] tab:text-[9vw] tab:leading-[0.9] tab:text-balance">
                <Heading titleIn={phoneTitleIn} />
              </h2>
              <BookCall
                className="mx-auto mt-8 h-11 gap-2 px-5 text-[16px] tab:mt-12 tab:h-14 tab:px-7 tab:text-[20px]"
                style={{ opacity: clamp01(phoneTitleIn * 1.5 - 0.5) }}
              />
              <div className="mt-10 flex flex-col gap-8 tab:mt-20 tab:grid tab:grid-cols-3 tab:gap-4">
                {footer.contacts.map((contact) => (
                  <Contact
                    key={contact.label}
                    {...contact}
                    className="gap-2"
                    labelClassName="text-[16px] tab:text-[18px]"
                    valueClassName="text-center text-[16px] [overflow-wrap:anywhere] tab:text-[18px]"
                  />
                ))}
              </div>
              <FooterLettering
                label={footer.lettering}
                className="-mx-4 mt-16 block aspect-[1510/303.3] w-[calc(100%+2rem)] tab:-mx-6 tab:mt-auto tab:w-[calc(100%+3rem)]"
              />
              <BottomBar className="mt-auto flex-col gap-6 pt-12 text-[14px] tab:mt-0 tab:flex-row tab:gap-4 tab:text-[16px]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The heading, a word at a time coming into focus as it rises. */
function Heading({ titleIn }: { titleIn: number }) {
  const words = footer.heading.split(" ");
  return words.map((word, i) => {
    const t = stagger(titleIn, i, words.length);
    return (
      <span key={i}>
        <span
          className="inline-block"
          style={{
            opacity: t,
            filter: t < 1 ? `blur(${(1 - t) * BLUR_EM}em)` : "none",
          }}
        >
          {word}
        </span>
        {i < words.length - 1 ? " " : null}
      </span>
    );
  });
}

/**
 * "Book a call" under the heading: square-cornered, sand,
 * lit from the top — opening Hyydesi's calendar in a new tab, an arrow after
 * the words that nudges along on hover.
 */
function BookCall({ className, style }: { className: string; style?: CSSProperties }) {
  return (
    <a
      href={site.booking}
      target="_blank"
      rel="noopener noreferrer"
      style={style}
      className={`group flex w-fit items-center border-t border-[#ffebd8] bg-gradient-to-b from-[#f5d6b9] to-[#d3b394] to-[72.392%] font-sans leading-none font-semibold whitespace-nowrap text-[#1c1c1c] [filter:drop-shadow(0_4px_5.7px_rgb(0_0_0/0.12))] btn-wipe [--wipe-edge:1px] [--wipe-ink:white] [--wipe:#1c1c1c] ${className}`}
    >
      Book a call
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[1.1em] transition-transform duration-300 group-hover:translate-x-0.5"
      >
        <path d="M4 10h12M11 5l5 5-5 5" />
      </svg>
    </a>
  );
}

/** One "label / link" pair (Figma 150:10591). */
function Contact({
  label,
  value,
  href,
  className,
  labelClassName,
  valueClassName,
}: {
  label: string;
  value: string;
  href: string;
  className: string;
  labelClassName: string;
  valueClassName: string;
}) {
  const external = href.startsWith("http");
  return (
    <div className={`flex flex-col items-center ${className}`}>
      <p className={`font-mono leading-normal ${labelClassName}`}>{label}</p>
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className={`font-sans leading-normal font-semibold underline decoration-from-font [text-underline-position:from-font] transition-opacity duration-300 hover:opacity-70 ${valueClassName}`}
      >
        {value}
      </a>
    </div>
  );
}

/** Figma 197:19594 — credit, back to top, and the socials. */
function BottomBar({ className }: { className: string }) {
  return (
    <div
      // From `lg`, three columns with the outer two equal, so Back to top
      // sits in the true middle whatever the credit and the socials measure.
      className={`flex items-center justify-between font-sans leading-normal font-semibold uppercase lg:grid lg:grid-cols-[1fr_auto_1fr] ${className}`}
    >
      <p className="opacity-60 max-md:text-center lg:justify-self-start">
        {footer.credit.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </p>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0 })}
        className="tap uppercase transition-opacity duration-300 hover:opacity-70"
      >
        Back to top
      </button>
      <div className="flex items-center gap-[2.5cqw] max-lg:flex-wrap max-lg:justify-center max-lg:gap-x-6 max-lg:gap-y-2 lg:justify-self-end">
        {footer.socials.map((social) => (
          <a
            key={social.label}
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            className="tap transition-opacity duration-300 hover:opacity-70"
          >
            {social.label}
          </a>
        ))}
      </div>
    </div>
  );
}
