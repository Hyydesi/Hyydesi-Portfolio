"use client";

import { type CSSProperties, type RefObject, memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CreatedToCreate } from "@/components/CreatedToCreate";
import { CyclingWord } from "@/components/CyclingWord";
import {
  BODY,
  BODY_INNER,
  DROPS,
  FLOOD_SLOWEST,
  STREAKS,
  bodyReach,
  dropAt,
  floodReach,
  outline,
  streakPath,
} from "@/components/inkSplat";
import { PixelWipe } from "@/components/PixelWipe";
import { TypeOn } from "@/components/TypeOn";
import { letterStrokes, letteringViewBox, timeline } from "@/data/lettering";
import { loadingRole, loadingWords, site } from "@/data/site";

/**
 * Loading (Figma 328:16319 → 328:16234 → 273:29316), in six beats:
 *
 * 1. The name and the role, side by side in the middle, over a counter —
 *    there from the first paint.
 * 2. They part to either side, and a ring of ticks opens out between them and
 *    turns. Down both edges, a column of words types on and keeps typing and
 *    clearing itself, the way the site's rails do.
 * 3. "I was created to create" writes itself, stroke by stroke, while the
 *    counter runs to 100.
 * 4. The ink drains: every stroke spirals in on the middle, nearest first,
 *    and pools, the strokes melting together on the way as if the lettering
 *    had been written in wet ink, the pool rippling as each one lands. The
 *    last of it lands with a splash: streaks shoot out and spatter flies
 *    (inkSplat). Everything else but the words fades.
 * 5. The splat floods out over the whole screen — spreading, its edge running
 *    out in fingers, the streaks and spatter bleeding wider — and goes white
 *    as it reaches the corners.
 * 6. The white gives way to the page in fine squares, from the bottom edge
 *    up (PixelWipe), and the page's own entrance plays as it is uncovered.
 *
 * The screen is in no hurry: everything up to the lettering runs on CSS from
 * the first paint, the lettering a fifth slower than its natural hand, and the
 * rest is played off one clock counted from that same first paint.
 *
 * Across the width the 1440 frame is laid out as the home stage is — shares
 * of it, and type in `cqw` — on a 1440/750 stage centred in the window. Below
 * `lg` there is no room for the columns or the parting, so the name and role
 * sit above the lettering and the counter below it.
 *
 * It plays on every full page load — a first visit and a refresh alike — and
 * never on a move from one page to another, which keeps the layout, and this
 * with it, mounted. It is rendered up from the server rather than switched on
 * once the page's script has run, so the first thing painted is this screen and
 * not a glimpse of the page it is about to cover.
 */

/** The beats, in seconds from the first paint. */
const LINE_STEP = 45;
const SPLIT_AT = 1.4;
const RING_AT = 1.8;
const WORDS_AT = 2.1;
/** The columns come in briskly: a row every 30ms, each typed in a blink. */
const WORD_ROW = 0.03;
const WORD_STEP = 16;
const WRITE_AT = 3;
/** The lettering writes a fifth slower than its natural hand. */
const WRITE_PACE = 1.2;
const WRITE_END = WRITE_AT + timeline().total * WRITE_PACE;
/** The ink runs in briskly, straight after the last stroke. */
const CURL_AT = WRITE_END + 0.3;
const CURL_S = 1.8;
/**
 * The splash, on a clock of its own rather than the ink's arrival, which comes
 * in a rush at the end: it sets off as the last strokes are on their way in
 * and opens out unhurriedly, so the streaks and spatter are seen going.
 */
const SPLASH_AT = CURL_AT + CURL_S * 0.78;
const SPLASH_S = 0.9;
/** The pool keeps moving a moment after the last ink lands, then goes still. */
const SETTLE_S = 0.6;
const FLOOD_AT = CURL_AT + CURL_S + SETTLE_S;
/** The flood eases off the splat and eases into the corners. */
const FLOOD_S = 1.1;
const REVEAL_AT = FLOOD_AT + FLOOD_S + 0.2;
const REVEAL_S = 2;
const END = REVEAL_AT + REVEAL_S;

/** "/ dế" follows the name in once the two have parted. */
const SLASH_AT = (SPLIT_AT + 1.3) * 1000;
const NICK_AT = SLASH_AT + 140;

/**
 * Where the drop pools, in the lettering's own units: the 214 circle Figma
 * draws at (613, 268) on the frame (273:29316), against the lettering's box
 * at (508.9, 204.4).
 */
const DROP = { cx: 211.06, cy: 170.6, r: 107 };

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

type Hit = { at: number; angle: number };

/**
 * The pool's surface while the ink runs in, as an offset to the body's edge:
 * a few slow waves travelling round the rim, and where each stroke lands, a
 * swell that pushes the edge out, springs back past it and dies away, the
 * way water takes a drop. `calm` (0 → 1) scales the lot, so it can settle to
 * nothing and leave the body exactly at rest.
 */
function slosh(a: number, t: number, hits: readonly Hit[], calm: number) {
  let k =
    0.03 * Math.sin(2 * a + 2.2 * t) +
    0.022 * Math.sin(3 * a - 3.1 * t + 1) +
    0.012 * Math.sin(5 * a + 4.7 * t + 2);
  for (const { at, angle } of hits) {
    const dt = t - at;
    if (dt > 1) continue;
    const off = wrap(a - angle);
    k += 0.11 * Math.exp(-dt / 0.2) * Math.cos(dt * 16) * Math.exp(-(off * off) / 0.18);
  }
  return k * calm;
}

/**
 * How big the splat's body lands, against the 214 circle Figma pools it in. Each
 * stroke dwindles to a speck as it runs in, so the eye credits the lettering
 * with far less ink than its true area; a blot that size reads as more ink
 * than ever went in. Kept to what the swirl looks like it carried.
 */
const INK = 0.6;

/** The splat's units, centred on the drop and `size` times its radius. */
const place = (size: number) => `translate(${DROP.cx} ${DROP.cy}) scale(${DROP.r * size})`;

/**
 * The squares that flash as the white gives way: the site's navy and greys,
 * no ink, so the band reads light against the white.
 */
const REVEAL_PALETTE = [
  ["#321ae0", 0.4],
  ["#c1c1c1", 0.35],
  ["#f0f0f0", 0.25],
] as const;

type Phase = "write" | "curl" | "flood" | "reveal" | "done";

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** A stable 0–1 per stroke and purpose, so the swirl is the same every load. */
function dice(i: number, salt: number) {
  let h = (i * 374761393 + salt * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/**
 * Per stroke: when in the curl it sets off, how far round it swirls, and so
 * where on the pool's rim it lands.
 *
 * The strokes nearest the drop go first and the outermost last, so the pull
 * spreads outward from the middle like water finding a drain, with a little
 * jitter so no two set off together. They all turn the same way, a quarter
 * to two thirds of a turn: one whirlpool, not a scatter.
 */
const SWIRL = (() => {
  const reach = letterStrokes.map((stroke) => {
    const n = stroke.d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    let x = 0;
    let y = 0;
    for (let i = 0; i + 1 < n.length; i += 2) {
      x += n[i];
      y += n[i + 1];
    }
    const points = Math.max(1, Math.floor(n.length / 2));
    return { x: x / points - DROP.cx, y: y / points - DROP.cy };
  });
  const far = Math.max(...reach.map(({ x, y }) => Math.hypot(x, y)));
  return reach.map(({ x, y }, i) => {
    const r = Math.hypot(x, y) / far;
    const turn = 100 + r * 120 + dice(i, 3) * 30;
    return {
      delay: r * 0.36 + dice(i, 1) * 0.08,
      turn,
      // The side of the pool it lands on: where it lay, carried round by its swirl.
      lands: Math.atan2(y, x) + (turn * Math.PI) / 180,
    };
  });
})();
/** Each stroke's own pull takes this share of the curl. */
const PULL_SPAN = 0.54;

/**
 * How far in a stroke has been drawn, 0 → 1, against its own progress: it
 * leans back a hair first, as if the surface tension were holding it, then
 * gathers speed all the way in — the drain pulls hardest at the end.
 */
const pull = (u: number) => 1.6 * u * u * u - 0.6 * u * u;

export function LoadingScreen() {
  const [phase, setPhase] = useState<Phase>("write");
  const [count, setCount] = useState(0);
  const [reveal, setReveal] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const strokesRef = useRef<(SVGPathElement | null)[]>([]);
  const poolRef = useRef<SVGSVGElement>(null);
  const gooRef = useRef<SVGGElement>(null);
  const splatRef = useRef<SVGGElement>(null);
  const bodyRef = useRef<SVGPathElement>(null);
  const streaksRef = useRef<(SVGPathElement | null)[]>([]);
  const dropsRef = useRef<(SVGEllipseElement | null)[]>([]);
  const blurRef = useRef<SVGFEGaussianBlurElement>(null);

  useEffect(() => {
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
    let floodRun = 0;
    let flooded = false;
    const landed = letterStrokes.map(() => false);
    const hits: Hit[] = [];
    let shown: Phase = "write";
    const enter = (next: Phase) => {
      if (shown === next) return;
      shown = next;
      setPhase(next);
    };

    const tick = (now: number) => {
      const t = (now - startedAt) / 1000;
      setCount(Math.round(clamp(t / WRITE_END) * 100));

      if (t >= CURL_AT) enter(t >= REVEAL_AT ? "reveal" : t >= FLOOD_AT ? "flood" : "curl");

      // The ink drains: each stroke spirals in on the drop's centre, turning
      // faster the closer it gets, the way water does round a plughole, while
      // the drop swells as the ink reaches it. The blur under the threshold
      // is what melts the strokes into one another and into the drop; it
      // rises gently and falls away again, so the drop lands with a clean
      // edge.
      const curl = clamp((t - CURL_AT) / CURL_S);
      if (curl > 0 && t < FLOOD_AT) {
        let arrived = 0;
        strokesRef.current.forEach((path, i) => {
          if (!path) return;
          const { delay, turn } = SWIRL[i];
          const e = pull(clamp((curl - delay) / PULL_SPAN));
          arrived += clamp((e - 0.75) / 0.25);
          if (!landed[i] && e >= 0.9) {
            landed[i] = true;
            hits.push({ at: t, angle: SWIRL[i].lands });
          }
          const scale = Math.max(0.02, 1 - 0.98 * e);
          // The turn follows the pull squared, so most of it happens in the
          // last stretch, near the middle.
          const angle = turn * Math.sign(e) * e * e;
          path.setAttribute(
            "transform",
            `rotate(${angle} ${DROP.cx} ${DROP.cy}) translate(${DROP.cx} ${DROP.cy}) scale(${scale}) translate(${-DROP.cx} ${-DROP.cy})`,
          );
        });
        // Fed only by the ink that has run in: a stroke counts once it is
        // nearly at the middle, and the pool's area keeps pace with the share
        // that has, so it never swells out over letters still on their way.
        // It settles with a slight overshoot as the last of it runs in.
        const share = arrived / letterStrokes.length;
        const settle = 1 + 0.05 * Math.sin(Math.PI * clamp((curl - 0.86) / 0.14));
        splatRef.current?.setAttribute("transform", place(INK * Math.sqrt(share) * settle));
        // Its surface moves like water: it stirs as the ink starts to land,
        // and calms over the settle so it comes to rest as the body the flood
        // takes up.
        const calm =
          clamp(share * 2.5) * (1 - easeInOut(clamp((t - (FLOOD_AT - SETTLE_S)) / SETTLE_S)));
        bodyRef.current?.setAttribute(
          "d",
          calm > 0 ? outline((a) => bodyReach(a) + slosh(a, t, hits, calm)) : BODY,
        );
        // And the last of it lands with a splash: the streaks reach out and
        // the spatter flies, slowing as it goes.
        const splash = 1 - (1 - clamp((t - SPLASH_AT) / SPLASH_S)) ** 2;
        streaksRef.current.forEach((el, i) => el?.setAttribute("d", streakPath(STREAKS[i], splash)));
        dropsRef.current.forEach((el, i) => el && drawDrop(el, dropAt(DROPS[i], splash)));
        // The blur gives way as the splash comes, so the streaks land as fine
        // as they are rather than melted away.
        blurRef.current?.setAttribute(
          "stdDeviation",
          String(5.5 * Math.sin(Math.PI * curl) ** 0.7 * (1 - splash)),
        );
      }

      // Then floods the screen. Not by growing: by spreading. The body's
      // edge runs outward, faster in some directions than others and fastest
      // down the streaks, so it advances in fingers; the streaks and spatter
      // bleed wider as it comes, and it swallows them. It eases off the still
      // splat rather than leaping from it, and eases into the corners.
      const flood = clamp((t - FLOOD_AT) / FLOOD_S);
      if (flood > 0 && !flooded) {
        const pool = poolRef.current;
        if (!floodRun && pool) {
          // Out of the filter, which would clip it to the lettering's box.
          gooRef.current?.removeAttribute("filter");
          const box = pool.getBoundingClientRect();
          const unit = (box.width / letteringViewBox.width) * DROP.r * INK;
          const cx = box.left + (DROP.cx / letteringViewBox.width) * box.width;
          const cy = box.top + (DROP.cy / letteringViewBox.height) * box.height;
          const corner = Math.hypot(
            Math.max(cx, window.innerWidth - cx),
            Math.max(cy, window.innerHeight - cy),
          );
          // Far enough that even the slowest stretch of edge clears the
          // farthest corner.
          floodRun = ((corner / unit) * 1.05 - BODY_INNER) / FLOOD_SLOWEST;
        }
        const e = (1 - Math.cos(Math.PI * flood)) / 2;
        bodyRef.current?.setAttribute("d", outline((a) => floodReach(a, floodRun * e, t)));
        streaksRef.current.forEach((el, i) => el?.setAttribute("d", streakPath(STREAKS[i], 1, 3 * e)));
        dropsRef.current.forEach((el, i) => el && drawDrop(el, dropAt(DROPS[i], 1, 2.5 * e)));
        // Ink while it runs, turning white as it reaches the corners.
        const shade = Math.round(23 + (255 - 23) * easeInOut(clamp((flood - 0.4) / 0.5)));
        gooRef.current?.setAttribute("fill", `rgb(${shade} ${shade} ${shade})`);
        if (flood >= 1) flooded = true;
      }

      setReveal(easeInOut(clamp((t - REVEAL_AT) / REVEAL_S)));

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
   * before the browser gets to it, and done again as the page is uncovered in
   * case it got there first. A link to an anchor keeps its anchor.
   */
  useLayoutEffect(() => {
    if (phase === "done" || window.location.hash) return;
    if (phase === "write") window.history.scrollRestoration = "manual";
    if (phase === "write" || phase === "reveal") window.scrollTo({ top: 0, behavior: "instant" });
  }, [phase]);

  /**
   * The page waits, covered, until the white starts giving way; from then it
   * plays its own entrance as it is uncovered.
   */
  const covering = phase === "write" || phase === "curl" || phase === "flood";
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (covering) root.dataset.intro = "playing";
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
  // The name, role, counter and ring go as the ink starts to run.
  const fade = `transition-opacity duration-700 ${writing ? "" : "opacity-0"}`;

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label={`Loading, ${count} percent`}
      className="fixed inset-0 z-[60]"
    >
      <PixelWipe progress={reveal} reverse columns={96} palette={REVEAL_PALETTE}>
        <div data-typing className="absolute inset-0 overflow-hidden bg-canvas">
          {/* The 1440/750 frame, centred down the window. */}
          <div className="absolute inset-0 lg:inset-auto lg:inset-x-0 lg:top-1/2 lg:aspect-[1440/750] lg:-translate-y-1/2 lg:[container-type:inline-size]">
            <div className={fade}>
              <Ring />
            </div>

            <Columns />

            <div className={fade}>
              <Byline />
            </div>

            {/* The lettering, its pooling, and the drop's flood all share the
                lettering's box (Figma 328:16243 with its bleed: 418 × 309 at
                508.9, 204.4), so the drop sits where Figma pools it whatever
                the window. */}
            <div className="absolute top-1/2 left-1/2 aspect-[418.412/309.242] w-[min(80vw,420px)] -translate-1/2 lg:top-[14.194cqw] lg:left-[35.343cqw] lg:w-[29.056cqw] lg:translate-none">
              <div className={phase === "write" ? "" : "invisible"}>
                <Lettering />
              </div>
              {phase !== "write" ? (
                <Pooling
                  poolRef={poolRef}
                  gooRef={gooRef}
                  strokesRef={strokesRef}
                  splatRef={splatRef}
                  bodyRef={bodyRef}
                  streaksRef={streaksRef}
                  dropsRef={dropsRef}
                  blurRef={blurRef}
                />
              ) : null}
            </div>

            {/* The counter (Figma 328:16240): 48 navy over the mono line,
                centred under the lettering at y 579. */}
            <div
              className={`absolute bottom-[12%] left-1/2 flex -translate-x-1/2 flex-col items-center gap-3 lg:top-[40.208cqw] lg:bottom-auto lg:gap-[0.833cqw] ${fade}`}
            >
              <p className="text-center font-sans text-[40px] leading-[1.21] font-medium text-navy tabular-nums lg:text-[3.333cqw] lg:leading-[4.028cqw]">
                {count}
              </p>
              <p className="font-mono text-[14px] leading-[1.32] tracking-[0.02em] whitespace-nowrap text-muted lg:text-[1.111cqw] lg:leading-[1.458cqw]">
                Take me a while..
              </p>
            </div>
          </div>
        </div>
      </PixelWipe>
    </div>
  );
}

/**
 * The name and the role. They start side by side in the middle (Figma
 * 328:16319, 22 apart at y 360) and part to 227 and 986 (328:16234), the role
 * darkening from grey as it goes. Each is placed where it ends and starts
 * from an offset, so the parting is a translate.
 */
const Byline = memo(function Byline() {
  return (
    <>
      <p
        className="loader-part absolute top-[14%] left-1/2 flex -translate-x-1/2 items-center gap-3 font-sans text-[20px] leading-[1.21] font-medium whitespace-nowrap text-strong lg:top-[25.069cqw] lg:left-[15.764cqw] lg:translate-none lg:gap-[1.111cqw] lg:text-[1.667cqw] lg:leading-[2.014cqw]"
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
        <span className="text-faint">
          <TypeOn text="/" at={SLASH_AT} step={LINE_STEP} />
        </span>
        <span className="text-faint">
          <TypeOn text="dế" at={NICK_AT} step={LINE_STEP} />
        </span>
      </p>
      <p
        className="loader-part absolute top-[calc(14%+36px)] left-1/2 -translate-x-1/2 font-sans text-[20px] leading-[1.21] whitespace-nowrap text-strong lg:top-[24.931cqw] lg:left-[68.472cqw] lg:translate-none lg:text-[1.667cqw] lg:leading-[2.014cqw]"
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

/** A drop's ellipse, turned to lie along the way it flew. */
function drawDrop(el: SVGEllipseElement, { cx, cy, rx, ry, deg }: ReturnType<typeof dropAt>) {
  el.setAttribute("cx", String(cx));
  el.setAttribute("cy", String(cy));
  el.setAttribute("rx", String(rx));
  el.setAttribute("ry", String(ry));
  el.setAttribute("transform", `rotate(${deg} ${cx} ${cy})`);
}

/**
 * The lettering again, finished, for the ink to run: each stroke its own
 * path, so each can swirl on its own beat, and the splat they pool into —
 * body, streaks and spatter, in the splat's own units. The whole is drawn
 * through a gooey filter — a blur, then a hard alpha threshold — which is what
 * makes strokes that touch flow into one another like wet ink. The blur starts
 * at nothing, so the swap from the write is seamless, and the filter comes off
 * for the flood, which runs far past the box it is cut to.
 */
function Pooling({
  poolRef,
  gooRef,
  strokesRef,
  splatRef,
  bodyRef,
  streaksRef,
  dropsRef,
  blurRef,
}: {
  poolRef: RefObject<SVGSVGElement | null>;
  gooRef: RefObject<SVGGElement | null>;
  strokesRef: RefObject<(SVGPathElement | null)[]>;
  splatRef: RefObject<SVGGElement | null>;
  bodyRef: RefObject<SVGPathElement | null>;
  streaksRef: RefObject<(SVGPathElement | null)[]>;
  dropsRef: RefObject<(SVGEllipseElement | null)[]>;
  blurRef: RefObject<SVGFEGaussianBlurElement | null>;
}) {
  const { width, height } = letteringViewBox;
  return (
    <svg
      ref={poolRef}
      aria-hidden
      viewBox={`0 0 ${width} ${height}`}
      className="absolute inset-0 size-full overflow-visible"
    >
      <defs>
        <filter
          id="loader-ink"
          filterUnits="userSpaceOnUse"
          x={-120}
          y={-120}
          width={width + 240}
          height={height + 240}
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur ref={blurRef} in="SourceGraphic" stdDeviation="0" />
          <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7" />
        </filter>
      </defs>
      <g ref={gooRef} filter="url(#loader-ink)" fill="var(--color-ink)">
        {letterStrokes.map((s, i) => (
          <path
            key={s.id}
            d={s.d}
            ref={(el) => {
              strokesRef.current[i] = el;
            }}
          />
        ))}
        <g ref={splatRef} transform={place(0)}>
          <path ref={bodyRef} d={BODY} />
          {STREAKS.map((streak, i) => (
            <path
              key={streak.a}
              ref={(el) => {
                streaksRef.current[i] = el;
              }}
            />
          ))}
          {DROPS.map((drop, i) => (
            <ellipse
              key={i}
              ref={(el) => {
                dropsRef.current[i] = el;
              }}
              rx={0}
              ry={0}
            />
          ))}
        </g>
      </g>
    </svg>
  );
}
