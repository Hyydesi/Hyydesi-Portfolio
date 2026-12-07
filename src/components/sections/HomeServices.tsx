"use client";

import { useEffect, useState } from "react";
import { LoopVideo } from "@/components/LoopVideo";
import { RollingText } from "@/components/RollingText";
import { anton } from "@/components/anton";
import { useEased } from "@/components/useEased";
import { BLOCK_MS, BLOCK_STAGGER_MS, BlockReveal } from "@/components/BlockReveal";
import { type Service, services, servicesIntro } from "@/data/site";

/**
 * Home's services (Figma 793:22449), the panel that comes up after About: a
 * screen of introduction, then a screen to a discipline, in the order they
 * have always come in.
 *
 * The introduction has the line ("Tech, with a little soul") where the
 * disciplines' names go, in the navy block reveal as the panel comes to rest
 * and rolling after, and the note low in the middle (Unica77 36, opened to 47 from Figma's 39, muted,
 * 598 wide at 620, 542 down); the frame waits a screen below its place and
 * the corner list at 1041, and both come up into their places as the page
 * scrolls on to the first discipline. Then, a screen to each:
 *
 *   - down the left, the discipline's name at the top (the display face,
 *     64 on 54 — tightened from Figma's 62 for Dinh Tuong's short caps — 453
 *     wide) and what it covers at the foot (20 on 24, 4 apart, muted);
 *     the disciplines are stacked a screen apart and that column scrolls up
 *     with the page, one coming up under the other;
 *   - on the right, one frame (817.8 × 460, corners 12) whose picture changes
 *     from within once a discipline's name has come to rest in its place:
 *     that discipline's clip then slides up into it behind a mask rising from
 *     its foot, the one before staying put under it;
 *   - in the bottom-right corner, the disciplines' names, the current one in
 *     full and the ones either side of it at 22% (round the ring, so there
 *     are always three), running up with the rest.
 *
 * `progress` (0 → 1) is how far through the disciplines the page is. It moves
 * in steps: a stretch of rest on each, then the move to the next, eased, and
 * all of it followed a little behind the scroll so the wheel's steps glide.
 * While `rolling`, the names' letters roll over one at a time.
 */

/** One discipline's screen, the height of the 1440×750 stage, in `cqw`. */
const SCREEN = 52.083;
/** Of each step between two disciplines, the share spent at rest at either end. */
const REST = 0.18;
/** How near a whole discipline the column has to be for its name to count as home. */
const HOME = 0.02;
/** The frame's change, once a name is home (the `frame-rise` keyframes). */
const RISE_MS = 900;
/** The corner list: a row, and the gap after it, 16 set on a 27 pitch. */
const PITCH = 1.875;
/**
 * How far below their places the frame (a screen, coming up with the page)
 * and the corner list (1041 against 649) wait on the introduction, in `cqw`.
 */
const FRAME_LOW = SCREEN;
const LIST_LOW = 27.222;
/**
 * A discipline's screen as laid out: the stage's height, or the window's where
 * the window is taller, so a tall window has each discipline fill it, its list
 * down at the window's foot and the next one's still out of sight below.
 */
const STEP = `max(100vh, ${SCREEN}cqw)`;
/**
 * The lists sit on a line this far above the foot of the window, in `cqw`
 * (48 at 1440). A window wider than 1440×750 cuts the stage short, so within
 * a discipline's screen the line is measured from whichever ends first — the
 * screen or the window — and they never run into the bottom edge.
 */
const FOOT = `calc(max(0px, ${SCREEN}cqw - 100vh) + 3.333cqw)`;
/** The same line for the corner list, which hangs from the window itself. */
const FOOT_WINDOW = "3.333cqw";

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export function HomeServices({
  progress,
  revealed,
  rolling,
}: {
  progress: number;
  revealed: boolean;
  rolling: boolean;
}) {
  const last = services.length - 1;
  // Where along the column the page is, in screens, resting on each: -1 the
  // introduction, then 0 to the last discipline.
  const t = useEased(progress) * (last + 1) - 1;
  const from = Math.min(Math.floor(t), last);
  const at = from + easeInOut(clamp01((t - from - REST) / (1 - 2 * REST)));
  // The frame and the corner list, low on the introduction, up by the first.
  const low = clamp01(-at);
  const listAt = Math.max(0, at);

  // The discipline whose name is home, and the frame's picture: it changes
  // only once a name has come to rest, the new clip rising over the old. On
  // the introduction it holds the first.
  const near = Math.round(at);
  const home = Math.abs(at - near) < HOME ? Math.max(0, near) : null;
  // Each clip keeps its key from when it rose, so the one going under is the
  // same element, still playing, and never moved in the page.
  type Shown = { index: number; key: number };
  const [frame, setFrame] = useState<{ shown: Shown; under: Shown | null }>({
    shown: { index: 0, key: 0 },
    under: null,
  });
  useEffect(() => {
    if (home === null) return;
    setFrame((now) =>
      home === now.shown.index
        ? now
        : { shown: { index: home, key: now.shown.key + 1 }, under: now.shown },
    );
  }, [home]);

  return (
    <>
      {/* The introduction, a screen above the first discipline, going up
          with the column. */}
      {at < 0.2 ? (
        <div
          className="absolute inset-x-0 top-0"
          style={{ height: STEP, transform: `translateY(calc(${-1 - at} * ${STEP}))` }}
        >
          <h2 className="absolute top-[7.569cqw] left-[1.111cqw] w-[31.458cqw] font-display text-[4.444cqw] leading-[3.778cqw] text-strong uppercase">
            <BlockReveal
              text={servicesIntro.heading}
              play={revealed}
              after={<RollingText text={servicesIntro.heading} active={rolling && at < -0.5} />}
            />
          </h2>
          <p className="absolute top-[37.639cqw] left-[43.056cqw] w-[41.528cqw] font-text text-[2.5cqw] leading-[3.264cqw] text-muted">
            <BlockReveal
              text={servicesIntro.body}
              play={revealed}
              delay={BLOCK_MS / 2 + 3 * BLOCK_STAGGER_MS}
            />
          </p>
        </div>
      ) : null}

      {/* The left-hand column, a screen to each discipline. */}
      <div className="absolute inset-y-0 left-0 w-[40cqw] overflow-hidden">
        {services.map((service, i) => {
          const d = i - at;
          if (Math.abs(d) > 1.2) return null;
          return (
            <div
              key={service.title}
              className="absolute inset-x-0 top-0"
              style={{ height: STEP, transform: `translateY(calc(${d} * ${STEP}))` }}
            >
              <h3 className="absolute top-[7.569cqw] left-[1.111cqw] w-[31.458cqw] font-display text-[4.444cqw] leading-[3.778cqw] text-strong uppercase">
                <RollingText text={service.title} active={rolling && Math.abs(d) < 0.5} />
              </h3>
              <ul
                className="absolute left-[1.111cqw] flex w-[19.097cqw] flex-col gap-[0.278cqw] font-text text-[1.389cqw] leading-[1.2] text-muted"
                style={{ bottom: FOOT }}
              >
                {service.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {/* The frame (Figma 793:22478): once a discipline's name is home, its
          clip rises into the frame over the last behind a mask opening from
          the foot. */}
      <div
        className="absolute top-[7.569cqw] left-[42.083cqw] aspect-[817.778/460] w-[56.79cqw] overflow-hidden bg-white"
        style={{ ["--rise-ms" as string]: `${RISE_MS}ms`, transform: low ? `translateY(${low * FRAME_LOW}cqw)` : undefined }}
      >
        {frame.under ? (
          <Clip key={frame.under.key} service={services[frame.under.index]} playing={rolling} />
        ) : null}
        <Clip
          key={frame.shown.key}
          service={services[frame.shown.index]}
          playing={rolling}
          rise={frame.shown.key > 0}
          onRisen={() => setFrame((now) => ({ ...now, under: null }))}
        />
      </div>

      {/* The corner list (Figma 793:22485): 224 wide, flush right 16 in, the
          current discipline in the middle row and the ones either side of it
          above and below — round the ring, so the first has the last above
          it and the last the first below, and all three rows are always
          filled. */}
      <div
        aria-hidden
        className="absolute right-[1.111cqw] w-[15.556cqw] overflow-hidden"
        style={{
          bottom: FOOT_WINDOW,
          height: `${PITCH * 3}cqw`,
          transform: low ? `translateY(${low * LIST_LOW}cqw)` : undefined,
        }}
      >
        {services.map((service, i) => {
          const n = services.length;
          // How far this row is from the current one, the short way round.
          const d = ((((i - listAt + n / 2) % n) + n) % n) - n / 2;
          const away = Math.abs(d);
          const opacity = away <= 1 ? 1 - 0.78 * away : Math.max(0, 0.22 * (2 - away));
          return (
            <p
              key={service.title}
              className="absolute inset-x-0 top-0 text-right font-text text-[1.111cqw] leading-[normal] text-strong"
              style={{ transform: `translateY(${(d + 1) * PITCH}cqw)`, opacity }}
            >
              {service.title}
            </p>
          );
        })}
      </div>
    </>
  );
}

/**
 * A discipline's clip filling the frame, rising into it when `rise` is set:
 * the mask opens from the foot while the picture slides up inside it.
 */
function Clip({
  service,
  playing,
  rise = false,
  onRisen,
}: {
  service: Service;
  /** Whether the services are on screen; the clip plays only then. */
  playing: boolean;
  rise?: boolean;
  onRisen?: () => void;
}) {
  if (!service.video) return null;
  return (
    <div
      className={`absolute inset-0 overflow-hidden ${rise ? "frame-rise" : ""}`}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) onRisen?.();
      }}
    >
      <LoopVideo
        src={service.video}
        small={service.videoSmall}
        poster={service.poster}
        active={playing}
        className={`pointer-events-none size-full object-cover ${rise ? "frame-rise-media" : ""}`}
      />
    </div>
  );
}

/**
 * A discipline's caption (Figma 363:79015), 12 in: its number on the left in
 * Unica77 20 (Figma: JetBrains Mono), its name from 202 in Anton caps — 44 rather than Figma's
 * 32, on a line as tall as itself with the number centred on it — and what it
 * covers flush right down the other side in Mono 14, 4 apart — in `cqw` of
 * the card, 950 wide in Figma. `compact` sets it for a phone: the name on the
 * left with the number in the right-hand corner, and the list under the name.
 */
export function ServiceCaption({
  service,
  index,
  compact = false,
}: {
  service: Service;
  index: number;
  compact?: boolean;
}) {
  const number = String(index + 1).padStart(2, "0");
  if (compact) {
    return (
      <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 leading-[normal]">
        <p className={`${anton.className} text-[26px] leading-none text-strong uppercase`}>
          {service.title}
        </p>
        <p className="font-mono text-[16px] font-medium text-muted">{number}</p>
        <ul className="flex flex-col gap-1 font-mono text-[13px] font-medium text-muted">
          {service.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-[20cqw_1fr_auto] items-start px-[1.263cqw] pt-[1.684cqw] leading-[normal]">
      <p className="font-mono text-[2.105cqw] leading-[4.632cqw] font-medium whitespace-nowrap text-muted">
        {number}
      </p>
      <p className={`${anton.className} pr-[1.684cqw] text-[4.632cqw] leading-none text-strong uppercase`}>
        {service.title}
      </p>
      <ul className="flex flex-col items-end gap-[0.421cqw] font-mono text-[1.474cqw] font-medium whitespace-nowrap text-muted">
        {service.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
