"use client";

import { type CSSProperties, memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { CreatedToCreate } from "@/components/CreatedToCreate";
import { CyclingWord } from "@/components/CyclingWord";
import { introSeen, markIntroSeen } from "@/components/introSeen";
import { PigmentTrail } from "@/components/PigmentTrail";
import { SoundCursor } from "@/components/SoundCursor";
import { TypeOn } from "@/components/TypeOn";
import { isMuted, isWaiting, onMuted } from "@/components/soundStore";
import { timeline } from "@/data/lettering";
import { loadingRole, loadingWords, site } from "@/data/site";

/**
 * Loading (Figma 793:22661 → 793:22576 → 793:22669 → 793:22754), in five
 * beats:
 *
 * 1. The name and the role, side by side in the middle, over a counter —
 *    there from the first paint — and down both edges, at once, a column of
 *    words that types on and keeps typing and clearing itself.
 * 2. The name and role part to either side, a ring of ticks opens out between
 *    them and turns, and "I was created to create" writes itself, stroke by
 *    stroke, at its own unhurried hand, while the counter runs to 100.
 * 3. Written, the screen turns navy and the lettering and the lines either
 *    side of it white; the ring, the columns and the counter go.
 * 4. The page's own ground comes up from the bottom edge over all of it, a
 *    band of sand running just ahead of it, its edge breaking hard to a
 *    point left of the middle as it rises and levelling out as it arrives
 *    (after the page hand-overs on monument.tv), until it fills the window.
 * 5. That ground is the page's: the screen goes, and Home's name rolls in on
 *    it (HomeHero).
 *
 * The cursor, while it plays: the "Click — to enable sound" pill while the
 * music is held back by the browser (SoundCursor), and once sound is on, or
 * turned off, the pigment the pointer paints behind everything — never both.
 *
 * It keeps moving: everything up to the lettering runs on CSS from the first
 * paint, and the rest is played off one clock counted from that same first
 * paint.
 *
 * Across the width the 1440 frame is laid out as the home stage is — shares
 * of it, and type in `cqw` — on a 1440/750 stage centred in the window. Below
 * `lg` there is no room for the columns or the parting, so the name and role
 * open in the middle of the window and rise to sit above the lettering as the
 * ring opens, the counter below it.
 *
 * It plays on the first full page load of a session (see introSeen) — a
 * refresh or a later full load in the same tab goes straight to the page — and
 * never on a move from one page to another, which keeps the layout, and this
 * with it, mounted. It is rendered up from the server rather than switched on
 * once the page's script has run, so the first thing painted is this screen and
 * not a glimpse of the page it is about to cover.
 */

/** The beats, in seconds from the first paint. */
const LINE_STEP = 45;
/**
 * The name and role hold side by side in the middle for a good beat before
 * they part, slowly (1.3s), the ring opening as they go.
 */
const SPLIT_AT = 1.4;
const RING_AT = 1.7;
/** The columns start typing straight away: a row every 30ms, each typed in a blink. */
const WORDS_AT = 0;
const WORD_ROW = 0.03;
const WORD_STEP = 16;
const WRITE_AT = 2.3;
/** The lettering writes nearly twice as quick as its natural hand. */
const WRITE_PACE = 0.55;
const WRITE_END = WRITE_AT + timeline().total * WRITE_PACE;
/** Written, the screen turns navy, and holds a beat on it. */
const NAVY_AT = WRITE_END + 0.25;
/** The turn to navy is slow and even: a second, everything changing together. */
const NAVY_S = 1;
/** Then the ground comes up over it, a band of sand running ahead of it. */
const RISE_AT = NAVY_AT + NAVY_S + 0.35;
const RISE_S = 1;
const TAIL_LEAD = 0.2;
const END = RISE_AT + TAIL_LEAD + RISE_S;
/**
 * How sharply the rising edge breaks, at its sharpest half way up, in shares
 * of the window's height: a kink a little left of the middle, the edge
 * falling to it from the left and climbing away from it to the right — a
 * harder, lopsided take on the dip Figma 793:22754 draws.
 */
const KINK = 0.34;

/** The rising edge at `p` (eased, 0 → 1), as a clip-path from the bottom up. */
function edge(p: number) {
  const y = (1 - p) * 100;
  const k = KINK * 100 * Math.sin(Math.PI * p);
  return `polygon(0% ${y - k * 0.35}%, 38% ${y + k}%, 100% ${y - k * 0.6}%, 100% 100%, 0% 100%)`;
}

/** "/ dế" follows the name in once the two have parted. */
const SLASH_AT = (SPLIT_AT + 1.1) * 1000;
const NICK_AT = SLASH_AT + 140;

type Phase = "write" | "navy" | "rise" | "done";

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Sound on, but held back by the browser until the reader presses something. */
const held = () => isWaiting() && !isMuted();

export function LoadingScreen() {
  const [phase, setPhase] = useState<Phase>("write");
  const [count, setCount] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const groundRef = useRef<HTMLDivElement>(null);
  const tailRef = useRef<HTMLDivElement>(null);
  const waiting = useSyncExternalStore(onMuted, held, () => true);

  // Already seen this session: stand down before anything is painted (the
  // <head> script has kept the screen hidden until now).
  useLayoutEffect(() => {
    if (introSeen()) setPhase("done");
  }, []);

  useEffect(() => {
    if (introSeen()) return;
    markIntroSeen();
    // Home brings its nav in as a beat of its own entrance, after this.
    if (window.location.pathname === "/") document.documentElement.dataset.heroNav = "hidden";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Nothing here moves under reduced motion, so don't sit on it — show it
      // briefly and get out of the way.
      setCount(100);
      const id = window.setTimeout(() => setPhase("done"), 600);
      return () => window.clearTimeout(id);
    }

    document.body.style.overflow = "hidden";

    // The CSS half has been playing since the screen was first painted, which
    // is before this script ran. Count from when it actually started, so the
    // two halves stay on one clock however long hydration took.
    const started = (rootRef.current?.getAnimations({ subtree: true }) ?? [])
      .map((animation) => animation.startTime)
      .filter((time): time is number => typeof time === "number");
    const startedAt = started.length ? Math.min(...started) : performance.now();

    let frame = 0;
    let shown: Phase = "write";
    const enter = (next: Phase) => {
      if (shown === next) return;
      shown = next;
      setPhase(next);
    };

    const tick = (now: number) => {
      const t = (now - startedAt) / 1000;
      setCount(Math.round(clamp((t - WRITE_AT / 2) / (WRITE_END - WRITE_AT / 2)) * 100));

      if (t >= NAVY_AT) enter(t >= RISE_AT ? "rise" : "navy");

      // The ground comes up, its edge breaking hardest half way and level as
      // it arrives, the sand band a beat ahead of it.
      const tail = easeInOut(clamp((t - RISE_AT) / RISE_S));
      const rise = easeInOut(clamp((t - RISE_AT - TAIL_LEAD) / RISE_S));
      if (tail > 0) tailRef.current?.style.setProperty("clip-path", edge(tail));
      if (rise > 0) groundRef.current?.style.setProperty("clip-path", edge(rise));

      if (t < END) frame = requestAnimationFrame(tick);
      else enter("done");
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  /**
   * A refresh starts from the top. Left to itself the browser puts the reader
   * back where they were — halfway down the home sequence, say — and the page
   * would be uncovered on some middle act instead of on Home. Taken over
   * before the browser gets to it, and done again as the ground comes up in
   * case it got there first. A link to an anchor keeps its anchor.
   *
   * Once the page is uncovered the browser has it back, so going on to a
   * project from halfway down Home and then back returns to that place
   * rather than to the top.
   */
  useLayoutEffect(() => {
    if (phase === "done") {
      window.history.scrollRestoration = "auto";
      return;
    }
    if (window.location.hash || introSeen()) return;
    if (phase === "write") window.history.scrollRestoration = "manual";
    if (phase === "write" || phase === "rise") window.scrollTo({ top: 0, behavior: "instant" });
  }, [phase]);

  /** The page waits, covered, until the ground has come all the way up. */
  const covering = phase !== "done";
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (covering && !introSeen()) root.dataset.intro = "playing";
    else delete root.dataset.intro;
    return () => {
      delete root.dataset.intro;
    };
  }, [covering]);

  useEffect(() => {
    if (phase === "done") document.body.style.overflow = "";
  }, [phase]);

  if (phase === "done") return null;

  const writing = phase === "write";
  const navy = !writing;
  // The ring, the columns and the counter go as the screen turns navy.
  const fade = `transition-opacity duration-[900ms] ease-in-out ${writing ? "" : "opacity-0"}`;

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label={`Loading, ${count} percent`}
      data-loading-screen
      className="fixed inset-0 z-[60]"
    >
      <div
        data-typing
        className={`absolute inset-0 overflow-hidden transition-colors duration-[1000ms] ease-in-out ${navy ? "bg-navy" : "bg-canvas"}`}
      >
        {/* Once sound is on, the cursor paints behind everything on it. */}
        {writing && !waiting ? <PigmentTrail className="absolute inset-0 size-full" /> : null}
        {/* The 1440/750 frame, centred down the window. */}
        <div className="absolute inset-0 lg:inset-auto lg:inset-x-0 lg:top-1/2 lg:aspect-[1440/750] lg:-translate-y-1/2 lg:[container-type:inline-size]">
          <div className={fade}>
            <Ring />
          </div>

          <div className={fade}>
            <Columns />
          </div>

          <Byline navy={navy} />

          {/* The lettering (Figma 328:16243 with its bleed: 418 × 309 at
              508.9, 204.4), its ink turning white with the screen. */}
          <div
            className="absolute top-1/2 left-1/2 aspect-[418.412/309.242] w-[min(80vw,420px)] -translate-1/2 lg:top-[14.194cqw] lg:left-[35.343cqw] lg:w-[29.056cqw] lg:translate-none"
            style={navy ? ({ "--color-ink": "#fff" } as CSSProperties) : undefined}
          >
            <Lettering />
          </div>

          {/* The counter (Figma 328:16240): 48 navy over the mono line,
              centred under the lettering at y 579. Both go on navy. */}
          <div className="absolute bottom-[12%] left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 lg:top-[40.208cqw] lg:bottom-auto lg:gap-[0.833cqw]">
            <p
              className={`text-center font-sans text-[40px] leading-[1.21] font-medium text-navy tabular-nums lg:text-[3.333cqw] lg:leading-[4.028cqw] ${fade}`}
            >
              {count}
            </p>
            <p
              className={`font-mono text-[14px] leading-[1.32] tracking-[0.02em] whitespace-nowrap text-muted lg:text-[1.111cqw] lg:leading-[1.458cqw] ${fade}`}
            >
              Take me a while..
            </p>
          </div>
        </div>

        {/* The page's ground, coming up over it all behind a band of sand. */}
        <div
          ref={tailRef}
          aria-hidden
          className="absolute inset-0 bg-sand"
          style={{ clipPath: edge(0) }}
        />
        <div
          ref={groundRef}
          aria-hidden
          className="absolute inset-0 bg-canvas"
          style={{ clipPath: edge(0) }}
        />
      </div>
      {covering ? <SoundCursor /> : null}
    </div>
  );
}

/**
 * The name and the role. They start side by side in the middle (Figma
 * 328:16319, 22 apart at y 360) and part to 227 and 986 (328:16234), the role
 * darkening from grey as it goes. Each is placed where it ends and starts
 * from an offset, so the parting is a translate.
 */
const Byline = memo(function Byline({ navy }: { navy: boolean }) {
  // "/ dế" in the name's own black, not a step lighter.
  const faint = `transition-colors duration-[1000ms] ease-in-out ${navy ? "text-white" : "text-strong"}`;
  return (
    <>
      <p
        className={`loader-part absolute top-[14%] left-1/2 flex -translate-x-1/2 items-center gap-3 font-sans text-[20px] leading-[1.21] font-medium whitespace-nowrap ${navy ? "text-white" : "text-strong"} lg:top-[25.069cqw] lg:left-[15.764cqw] lg:translate-none lg:gap-[1.111cqw] lg:text-[1.667cqw] lg:leading-[2.014cqw]`}
        style={
          {
            "--at": `${SPLIT_AT}s`,
            "--from-x": "22.153cqw",
            "--from-colour": "var(--color-strong)",
          } as CSSProperties
        }
      >
        <span>
          {site.name}
        </span>
        {/* On a phone the whole line, "/ dế" and all, is centred over the
            role and there from the start. From `lg` it types on once the
            name has parted from the role, which it would otherwise run into. */}
        <span className="flex items-center gap-3 max-lg:[&_.type-char]:animate-none! max-lg:[&_.type-char]:opacity-100! lg:contents">
          <span className={faint}>
            <TypeOn text="/" at={SLASH_AT} step={LINE_STEP} />
          </span>
          <span className={faint}>
            <TypeOn text="dế" at={NICK_AT} step={LINE_STEP} />
          </span>
        </span>
      </p>
      <p
        className={`loader-part absolute top-[calc(14%+36px)] left-1/2 -translate-x-1/2 font-sans text-[20px] leading-[1.21] whitespace-nowrap lg:top-[24.931cqw] lg:left-[68.472cqw] lg:translate-none lg:text-[1.667cqw] lg:leading-[2.014cqw] ${navy ? "text-white" : "text-strong"}`}
        style={
          {
            "--at": `${SPLIT_AT}s`,
            "--from-x": "-18.125cqw",
            "--from-colour": "var(--color-grey)",
          } as CSSProperties
        }
      >
        {loadingRole}
      </p>
    </>
  );
});

/**
 * The ring of ticks behind everything (Figma `o_rotate`, 822 square on the
 * frame's centre): 200 ticks, 14.5 long at its rim, opening out from the
 * middle and then turning.
 */
const TICKS = 200;
const Ring = memo(function Ring() {
  return (
    <div
      aria-hidden
      className="loader-ring absolute top-1/2 left-1/2 size-[150vw] -translate-1/2 lg:top-[-2.5cqw] lg:left-[21.458cqw] lg:size-[57.083cqw] lg:translate-none"
      style={{ "--at": `${RING_AT}s` } as CSSProperties}
    >
      <svg viewBox="0 0 822 822" className="size-full">
        <g stroke="#afafaf" strokeOpacity={0.5} strokeWidth={1.8}>
          {Array.from({ length: TICKS }, (_, i) => {
            const a = (i / TICKS) * Math.PI * 2;
            const cos = Math.cos(a);
            const sin = Math.sin(a);
            return (
              <line
                key={i}
                x1={(411 + 396.5 * cos).toFixed(2)}
                y1={(411 + 396.5 * sin).toFixed(2)}
                x2={(411 + 411 * cos).toFixed(2)}
                y2={(411 + 411 * sin).toFixed(2)}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
});

/**
 * The words down both edges (Figma 328:16276 and 328:16297), the same list
 * either side, the right-hand one set flush right. They type on a row at a
 * time and then each keeps typing and clearing itself on its own beat.
 */
const Columns = memo(function Columns() {
  const column = (side: "left" | "right") => (
    <ul
      aria-hidden
      className={`absolute top-[10.556cqw] hidden w-[13.194cqw] flex-col gap-[0.278cqw] font-mono text-[1.111cqw] leading-[1.458cqw] tracking-[0.02em] text-faint uppercase lg:flex ${
        side === "left" ? "left-[1.111cqw]" : "left-[86.042cqw] text-right"
      }`}
    >
      {loadingWords.map((word, i) => (
        <li key={word}>
          <CyclingWord
            text={word}
            at={(WORDS_AT + i * WORD_ROW) * 1000 + (side === "right" ? 60 : 0)}
            step={WORD_STEP}
            // At the cycle's own pace, so each word clears and types on again
            // at least once before the screen moves on.
            pace={1}
            salt={side === "right" ? 7 : 0}
          />
        </li>
      ))}
    </ul>
  );
  return (
    <>
      {column("left")}
      {column("right")}
    </>
  );
});

/** The write, held back until the two lines have parted. */
const Lettering = memo(function Lettering() {
  return <CreatedToCreate id="lettering-loading" at={WRITE_AT} pace={WRITE_PACE} />;
});
