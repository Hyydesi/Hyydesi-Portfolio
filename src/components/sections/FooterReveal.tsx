"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { footer } from "@/data/site";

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
 * Below `lg` there is no stage to pin against, so the footer simply stacks.
 */

/** Scroll, as a share of the screen's height, over which the window opens. */
const OPEN_VH = 0.71;

/** The pill, in `cqw`: 120×180 on the 1440 stage, rounded right off. */
const PILL_W_CQW = 8.333;
const PILL_H_CQW = 12.5;

/** The frame is 1057 tall on the 1440 stage — taller than most windows. */
const FRAME_CQW = 73.403;
/** Where the heading block starts in it: 155 down. */
const TITLE_TOP_CQW = 10.764;
/** The lettering (197:19592): 289 tall, its foot 111 above the frame's bottom. */
const LETTERING_H_CQW = 20.069;
const LETTERING_BOTTOM_CQW = 7.708;

/**
 * How much of the screen, from the bottom edge up, the heading climbs through
 * while it comes into focus. On the reference it is still soft entering the
 * lower half and sharp by the middle.
 */
const TITLE_SPAN = 0.55;
/** How soft a word is before it comes into focus — artem's own 0.3em, a touch more. */
const BLUR_EM = 0.4;
/** And the stretch the lettering's mask opens over, the way the works plates do. */
const LETTERING_SPAN = 0.45;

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
type View = { scrolled: number; vh: number; width: number };

export function FooterReveal() {
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ scrolled: 0, vh: 0, width: 0 });

  useEffect(() => {
    const track = trackRef.current;
    const stageEl = stageRef.current;
    const flow = flowRef.current;
    if (!track || !stageEl || !flow) return;

    // Matches the `lg` breakpoint the pinned stage is gated on.
    const stage = window.matchMedia("(min-width: 64rem)");
    const root = document.documentElement;
    let frame = 0;

    const read = () => {
      frame = 0;
      const vh = window.innerHeight;
      let light: boolean;
      if (stage.matches) {
        const top = track.getBoundingClientRect().top;
        // The stage's own width is what `cqw` is measured against — the
        // window's, less the scrollbar.
        const width = stageEl.clientWidth;
        setView({ scrolled: -top, vh, width });
        const { h } = windowSize(clamp01(-top / (OPEN_VH * vh)));
        const edge = Math.max(0, (vh - (h / 100) * width) / 2);
        light = top <= 0 && edge <= NAV_CLEAR_PX;
      } else {
        light = flow.getBoundingClientRect().top <= NAV_CLEAR_PX;
      }
      // The nav reads this to turn white over the navy — see globals.css.
      if (light) root.dataset.navTone = "light";
      else delete root.dataset.navTone;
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
      delete root.dataset.navTone;
    };
  }, []);

  const { scrolled, vh, width } = view;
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

  const letteringTop =
    vh - rise + frameHeight - cqw(LETTERING_BOTTOM_CQW + LETTERING_H_CQW);
  const lettering = measured ? clamp01((vh - letteringTop) / (LETTERING_SPAN * vh)) : 0;

  const words = footer.heading.split(" ");

  return (
    <section id="contact" aria-label="Contact">
      {/* One screen for the stage itself, and the frame's height to scroll
          through it. */}
      <div
        ref={trackRef}
        className="relative hidden lg:block"
        style={{ height: `calc(100vh + max(${FRAME_CQW}cqw, 100vh))` }}
      >
        <div
          ref={stageRef}
          className="sticky top-0 h-screen overflow-hidden [container-type:inline-size]"
        >
          {/* The window. Percentages in `inset()` are of this box, so it stays
              centred on the screen; the `max()` is the height cap. */}
          <div
            className="absolute inset-0 overflow-hidden bg-navy text-white"
            style={{
              clipPath: [
                "inset(",
                `max(0px, calc((100% - ${h}cqw) / 2))`,
                `calc((100% - ${w}cqw) / 2)`,
                `round ${(1 - open) * (PILL_W_CQW / 2)}cqw)`,
              ].join(" "),
            }}
          >
            {/* The frame starts a full screen down — out of sight until the
                section pins — and climbs from there. It is never shorter than
                the screen, so the bottom bar always ends on the bottom edge. */}
            <div
              className="absolute inset-x-0 top-0"
              style={{
                height: `max(${FRAME_CQW}cqw, 100vh)`,
                transform: `translateY(calc(100vh - ${rise}px))`,
              }}
            >
              <div className="absolute top-[10.764cqw] left-1/2 flex w-[63.125%] -translate-x-1/2 flex-col items-center gap-[2.778cqw]">
                <h2 className="text-center font-display text-[5.556cqw] leading-[4.722cqw]">
                  {words.map((word, i) => {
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
                  })}
                </h2>

                <div className="flex w-[25.417cqw] flex-col gap-[2.222cqw]">
                  {footer.contacts.map((contact) => (
                    <Contact
                      key={contact.label}
                      {...contact}
                      className="gap-[0.833cqw]"
                      labelClassName="text-[1.389cqw] tracking-[0.028cqw]"
                      valueClassName="text-[1.667cqw] tracking-[0.033cqw] whitespace-nowrap"
                    />
                  ))}
                </div>
              </div>

              {/* Figma 197:19592 — 1483×289, hanging 24 off the left edge. It
                  climbs into a mask cut to its own box as it comes up the
                  screen, like the plates in the works column. */}
              <div
                className="absolute bottom-[7.708cqw] left-[-1.667cqw] h-[20.069cqw] w-[102.986cqw]"
                style={{ clipPath: `inset(${(1 - lettering) * 100}% 0 0 0)` }}
              >
                <div
                  className="absolute inset-0"
                  style={{ transform: `translateY(${(1 - lettering) * 30}%)` }}
                >
                  <Image
                    src="/assets/footer-hyydesi-phan.svg"
                    alt={footer.lettering}
                    fill
                    sizes="103vw"
                  />
                </div>
              </div>

              <BottomBar className="absolute inset-x-0 bottom-0 p-[1.667cqw] text-[1.111cqw]" />
            </div>
          </div>
        </div>
      </div>

      <div ref={flowRef} className="bg-navy px-4 pt-32 pb-6 text-white lg:hidden">
        <h2 className="text-center font-display text-[clamp(28px,10vw,40px)] leading-[0.95]">
          {footer.heading}
        </h2>
        <div className="mt-10 flex flex-col gap-8">
          {footer.contacts.map((contact) => (
            <Contact
              key={contact.label}
              {...contact}
              className="gap-2"
              labelClassName="text-[16px]"
              valueClassName="text-center text-[16px] [overflow-wrap:anywhere]"
            />
          ))}
        </div>
        <div className="relative -mx-4 mt-16 aspect-[1483/289]">
          <Image src="/assets/footer-hyydesi-phan.svg" alt={footer.lettering} fill sizes="100vw" />
        </div>
        <BottomBar className="mt-12 flex-col gap-6 text-[14px]" />
      </div>
    </section>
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
      className={`flex items-center justify-between font-sans leading-normal font-semibold uppercase ${className}`}
    >
      <p className="opacity-60 max-lg:text-center lg:w-[22.222cqw]">
        {footer.credit.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </p>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0 })}
        className="uppercase transition-opacity duration-300 hover:opacity-70"
      >
        Back to top
      </button>
      <div className="flex items-center gap-[2.5cqw] max-lg:flex-wrap max-lg:justify-center max-lg:gap-x-6 max-lg:gap-y-2">
        {footer.socials.map((social) => (
          <a
            key={social.label}
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            className="transition-opacity duration-300 hover:opacity-70"
          >
            {social.label}
          </a>
        ))}
      </div>
    </div>
  );
}
