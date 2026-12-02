"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CreatedToCreate } from "@/components/CreatedToCreate";
import { ScrambleText } from "@/components/ScrambleText";
import { type PlaygroundItem, playgroundItems, playgroundOpening } from "@/data/playground";

/**
 * /universe, after the Universe page on pensatori-irrazionali.com: every
 * picture on the site loose on a dark field under a scatter of stars, spread
 * in every direction for as far as anyone drags.
 *
 * The field is one pattern of cells tiled without end. Each tile is placed
 * modulo the pattern's size inside a window just wider than the screen, so a
 * tile that leaves one edge comes straight back in at the other and a hundred
 * or so elements stand in for a plane with no edges. Everything is written
 * straight onto the elements each frame; React only builds the pattern.
 *
 * On the move, the field bends into a globe: every tile is set on a sphere
 * tangent to the screen and turned to face out from it, so the middle stays
 * flat while the edges curve away, foreshorten and sink into the dark, and
 * the whole field draws back a little. How far it bends follows how fast it
 * is going — a flick bends it hard, holding still flattens it even with the
 * button down — and flung, it glides on and slows as it flattens out.
 *
 * Without a button down, the field still answers the pointer: it leans away
 * from wherever the pointer is, a little and lazily, as if the camera were
 * turning to look that way.
 *
 * Behind it the lettering sits faint in the middle and leans gently after the
 * movement before settling back, and the stars stream past on their own and
 * with the field, the larger (nearer) ones faster than the faint ones. A tile clicked flies out to the middle of
 * the screen, the field goes dark around it, and its title comes up
 * underneath out of noise; closing flies it back into a field that has
 * meanwhile been brought round so that its place is the middle of the screen.
 */

/** How far the field trails the pointer, as a time constant. */
const FOLLOW_TAU = 70;
/**
 * The bend. At full bend the sphere's radius is this share of the window's
 * width and the field has drawn back to ZOOM_MIN. Full bend is reached at
 * BEND_SPEED px/ms; it comes on quickly and eases off more slowly.
 */
const BEND_RADIUS = 0.95;
const ZOOM_MIN = 0.85;
const BEND_SPEED = 0.35;
const BEND_RISE_TAU = 90;
const BEND_FALL_TAU = 280;
/** The camera's distance from the screen, as a share of the window's width. */
const PERSPECTIVE = 1.1;
/** How much of its speed a flung field keeps per 16ms. */
const FRICTION = 0.94;
/** A press that travels less than this is a click, and never grabs the field. */
const CLICK_SLOP = 6;
/** A release this long after the last movement is a stop, not a fling. */
const FLING_WINDOW = 80;
/**
 * How far the stars travel for a pixel of field, and their own drift in px/ms,
 * both for a star of average size; each star scales them by its size, so the
 * near ones pass the far ones.
 */
const STAR_DEPTH = 0.18;
const STAR_DRIFT = { x: 0.03, y: 0.012 };
/**
 * How far the field leans away from the pointer, at the window's edge, as a
 * share of the window; and how lazily it gets there.
 */
const HOVER_RANGE = 0.08;
const HOVER_TAU = 450;
/** How far the lettering leans after the movement, per px/ms, and at most. */
const EMBLEM_LEAN = 45;
const EMBLEM_MAX = 36;

const FLIGHT_MS = 800;
const FLIGHT_EASE = "cubic-bezier(0.76, 0, 0.24, 1)";
const FADE_MS = 400;

type Tile = { item: PlaygroundItem; x: number; y: number; w: number; h: number };
type Grid = { cellW: number; cellH: number; width: number; height: number; tiles: Tile[] };
type Star = { x: number; y: number; r: number; a: number; speed: number; phase: number };
type Rect = { left: number; top: number; width: number; height: number };

type View = {
  index: number;
  item: PlaygroundItem;
  /** What the tile was showing, which is already loaded, to fly with. */
  src: string;
  from: Rect;
  to: Rect;
  phase: "in" | "open" | "out";
};

/** A stable number in [0, 1) for a cell, so the scatter is the same on every visit. */
function noise(a: number, b: number, salt: number) {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263) ^ Math.imul(salt, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * The pattern: enough cells that, drawn back to ZOOM_MIN, the screen is still
 * covered with a cell to spare at each edge.
 *
 * Tiles are sized by area rather than by their long side, so a wide picture
 * and a square one of the same size weigh about the same, and the sizes run
 * from small to nearly the whole cell so no two neighbours match. However
 * large, a tile keeps a sliver of its cell clear on every side, and it is
 * nudged off the cell's middle only within the room it leaves — a small tile
 * wanders, a large one stays put — so the field is close without anything
 * touching.
 */
const SIZE_MIN = 0.55;
const SIZE_MAX = 0.95;
const FILL = 0.82;
const WANDER = 0.6;

function buildGrid(vw: number, vh: number): Grid {
  // About three pictures across, each around a sixth to a quarter of the
  // window's width.
  const cellW = vw >= 1024 ? Math.max(300, vw * 0.32) : Math.max(220, vw * 0.62);
  const cellH = cellW * 0.88;
  let cols = Math.ceil(vw / ZOOM_MIN / cellW) + 2;
  let rows = Math.ceil(vh / ZOOM_MIN / cellH) + 2;
  // And enough that every picture has a cell before the pattern repeats,
  // growing whichever way keeps it closer to square.
  while (rows * cols < playgroundItems.length) {
    if (cols * cellW <= rows * cellH) cols++;
    else rows++;
  }
  const picks = assign(rows, cols, playgroundItems.length);

  const tiles: Tile[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const item = playgroundItems[picks[r * cols + c]];
      const ratio = item.width / item.height;
      const size = cellH * (SIZE_MIN + (SIZE_MAX - SIZE_MIN) * noise(r, c, 1));
      let w = size * Math.sqrt(ratio);
      let h = size / Math.sqrt(ratio);
      const fit = Math.min(1, (cellW * FILL) / w, (cellH * FILL) / h);
      w *= fit;
      h *= fit;
      tiles.push({
        item,
        x: (c + 0.5) * cellW + (noise(r, c, 2) * 2 - 1) * ((cellW - w) / 2) * WANDER,
        y: (r + 0.5) * cellH + (noise(r, c, 3) * 2 - 1) * ((cellH - h) / 2) * WANDER,
        w,
        h,
      });
    }
  }
  return { cellW, cellH, width: cols * cellW, height: rows * cellH, tiles };
}

/**
 * Which picture goes in which cell: the next one in order that isn't already
 * within two cells — across the pattern's seams too, since it wraps — so the
 * pattern repeats but never a picture beside or near itself.
 */
function assign(rows: number, cols: number, count: number) {
  const picks = new Array<number>(rows * cols).fill(-1);
  // The opening block first, in the top-left corner of the pattern, where
  // the camera starts.
  const seeded = new Set<number>();
  playgroundOpening.forEach((row, r) =>
    row.forEach((src, c) => {
      const pick = playgroundItems.findIndex((item) => item.src === src);
      if (pick < 0 || r >= rows || c >= cols) return;
      picks[r * cols + c] = pick;
      seeded.add(r * cols + c);
    }),
  );
  const near = (r: number, c: number, pick: number) => {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        if (picks[mod(r + dr, rows) * cols + mod(c + dc, cols)] === pick) return true;
      }
    }
    return false;
  };
  let next = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (seeded.has(r * cols + c)) continue;
      let pick = next % count;
      for (let k = 0; k < count; k++) {
        const candidate = (next + k) % count;
        if (!near(r, c, candidate)) {
          pick = candidate;
          break;
        }
      }
      picks[r * cols + c] = pick;
      next = pick + 1;
    }
  }
  return picks;
}

/** A star of average size — the one the travel and drift are given for. */
const STAR_MEAN_R = 1.05;

function makeStars(vw: number, vh: number): Star[] {
  // About one to every 2800 px² of window, a little larger and brighter than
  // they were, by request, so the field reads as a field of stars.
  const count = Math.round((vw * vh) / 2800);
  return Array.from({ length: count }, (_, i) => ({
    x: noise(i, 0, 11),
    y: noise(i, 0, 12),
    r: 0.55 + noise(i, 0, 13) * 1,
    a: 0.3 + noise(i, 0, 14) * 0.55,
    speed: 0.0005 + noise(i, 0, 15) * 0.0015,
    phase: noise(i, 0, 16) * Math.PI * 2,
  }));
}

/**
 * The nav is fixed over the top of the window and takes the clicks there, so
 * nothing of the open view — the Close above the picture least of all — may
 * start above this. Below the picture, room is kept for the title.
 */
const NAV_CLEAR = 136;
const CLOSE_ROOM = 44;
const TITLE_ROOM = 120;

/** Where an open picture sits: as large as fits, a little above the middle. */
function stageRect(item: PlaygroundItem, vw: number, vh: number): Rect {
  const maxW = Math.min(vw * (vw >= 1024 ? 0.5 : 0.86), 860);
  const maxH = Math.min(vh * 0.55, vh - NAV_CLEAR - CLOSE_ROOM - TITLE_ROOM);
  const ratio = item.width / item.height;
  let width = maxW;
  let height = width / ratio;
  if (height > maxH) {
    height = maxH;
    width = height * ratio;
  }
  const top = Math.max(vh * 0.47 - height / 2, NAV_CLEAR + CLOSE_ROOM);
  return { left: (vw - width) / 2, top, width, height };
}

/** The transform that lays a box drawn at `to` over `from`. */
function over(from: Rect, to: Rect) {
  return `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;
}

export function PlaygroundUniverse() {
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const emblemRef = useRef<HTMLDivElement>(null);
  const starsRef = useRef<HTMLCanvasElement>(null);
  const flightRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [grid, setGrid] = useState<Grid | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [touched, setTouched] = useState(false);

  /** Everything the frame loop reads and the handlers write. */
  const motion = useRef({
    target: { x: 0, y: 0 },
    at: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    zoom: 1,
    bend: 0,
    /** The field's actual speed last frame, px/ms, which the bend follows. */
    speed: { x: 0, y: 0 },
    lean: { x: 0, y: 0 },
    drift: { x: 0, y: 0 },
    /** The lean away from the pointer, and where it is heading. */
    hover: { x: 0, y: 0 },
    hoverTo: { x: 0, y: 0 },
    held: false,
    suppressClick: false,
    viewing: false,
    dirty: true,
  });
  const gridRef = useRef<Grid | null>(null);
  gridRef.current = grid;

  useEffect(() => {
    motion.current.viewing = view !== null;
  }, [view]);

  // The nav is drawn for the light canvas; over this field it goes white.
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.navTone = "light";
    return () => {
      delete root.dataset.navTone;
    };
  }, []);

  // The pattern and the stars are cut to the window, and cut again when it
  // changes size. An open picture is closed rather than carried across.
  useEffect(() => {
    let stars: Star[] = [];
    const build = () => {
      const g = buildGrid(window.innerWidth, window.innerHeight);
      setGrid(g);
      // Opened on the middle of the opening block: its centre column, between
      // its two rows.
      const start = { x: -g.cellW * (playgroundOpening[0].length / 2), y: -g.cellH * (playgroundOpening.length / 2) };
      motion.current.at = { ...start };
      motion.current.target = { ...start };
      stars = makeStars(window.innerWidth, window.innerHeight);
      setView(null);
      motion.current.dirty = true;
    };
    build();

    const canvas = starsRef.current;
    const ctx = canvas?.getContext("2d");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const layout = () => {
      const g = gridRef.current;
      if (!g) return;
      const { at, hover, zoom, bend } = motion.current;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Tiles are placed from the middle of the screen. The window the
      // pattern is folded into is what is on screen at this zoom, and a cell
      // beyond it on every side.
      const left = -vw / 2 / zoom - g.cellW;
      const top = -vh / 2 / zoom - g.cellH;
      const radius = bend > 0.001 ? (BEND_RADIUS * vw) / zoom / bend : 0;
      g.tiles.forEach((tile, i) => {
        const el = tileRefs.current[i];
        if (!el) return;
        const x = mod(tile.x + at.x + hover.x - left, g.width) + left;
        const y = mod(tile.y + at.y + hover.y - top, g.height) + top;
        if (!radius) {
          el.style.transform = `translate3d(${(x - tile.w / 2).toFixed(1)}px, ${(y - tile.h / 2).toFixed(1)}px, 0)`;
          return;
        }
        // Wrapped onto the sphere: as far round it as the tile is across the
        // flat field, set back by the curve and turned to face out.
        const ax = x / radius;
        const ay = y / radius;
        const sx = radius * Math.sin(ax);
        const sy = radius * Math.sin(ay);
        const sz = radius * (Math.cos(ax) - 1) + radius * (Math.cos(ay) - 1);
        el.style.transform =
          `translate3d(${(sx - tile.w / 2).toFixed(1)}px, ${(sy - tile.h / 2).toFixed(1)}px, ${sz.toFixed(1)}px) ` +
          `rotateY(${ax.toFixed(4)}rad) rotateX(${(-ay).toFixed(4)}rad)`;
      });
      if (planeRef.current) planeRef.current.style.transform = `scale(${zoom.toFixed(4)})`;
      if (fieldRef.current) fieldRef.current.style.perspective = `${Math.round(PERSPECTIVE * vw)}px`;
      if (shadeRef.current) shadeRef.current.style.opacity = bend.toFixed(3);
    };

    const paintStars = (now: number) => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (canvas.width !== Math.round(vw * dpr) || canvas.height !== Math.round(vh * dpr)) {
        canvas.width = Math.round(vw * dpr);
        canvas.height = Math.round(vh * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);
      ctx.fillStyle = "#fff";
      const { at, hover, drift } = motion.current;
      for (const star of stars) {
        const near = star.r / STAR_MEAN_R;
        const x = mod(star.x * vw + ((at.x + hover.x) * STAR_DEPTH + drift.x) * near, vw);
        const y = mod(star.y * vh + ((at.y + hover.y) * STAR_DEPTH + drift.y) * near, vh);
        const twinkle = still ? 1 : 0.55 + 0.45 * Math.sin(now * star.speed + star.phase);
        ctx.globalAlpha = star.a * twinkle;
        ctx.beginPath();
        ctx.arc(x, y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      const m = motion.current;

      if (!m.held && (m.velocity.x || m.velocity.y)) {
        m.target.x += m.velocity.x * dt;
        m.target.y += m.velocity.y * dt;
        const keep = FRICTION ** (dt / 16);
        m.velocity.x *= keep;
        m.velocity.y *= keep;
        if (Math.hypot(m.velocity.x, m.velocity.y) < 0.005) m.velocity = { x: 0, y: 0 };
      }

      const follow = still ? 1 : 1 - Math.exp(-dt / FOLLOW_TAU);
      const dx = m.target.x - m.at.x;
      const dy = m.target.y - m.at.y;
      const travelling = Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05;
      const stepX = travelling ? dx * follow : 0;
      const stepY = travelling ? dy * follow : 0;
      m.at.x += stepX;
      m.at.y += stepY;
      m.speed = { x: stepX / Math.max(dt, 1), y: stepY / Math.max(dt, 1) };

      // The bend follows the speed, coming on fast and going off slower.
      const bendTo = still ? 0 : Math.min(1, Math.hypot(m.speed.x, m.speed.y) / BEND_SPEED);
      const tau = bendTo > m.bend ? BEND_RISE_TAU : BEND_FALL_TAU;
      const bent = Math.abs(bendTo - m.bend) > 0.0005;
      if (bent) m.bend += (bendTo - m.bend) * (1 - Math.exp(-dt / tau));
      else m.bend = bendTo;
      m.zoom = 1 - (1 - ZOOM_MIN) * m.bend;

      const hx = m.hoverTo.x - m.hover.x;
      const hy = m.hoverTo.y - m.hover.y;
      const leaning = Math.abs(hx) > 0.05 || Math.abs(hy) > 0.05;
      if (leaning) {
        const ease = still ? 1 : 1 - Math.exp(-dt / HOVER_TAU);
        m.hover.x += hx * ease;
        m.hover.y += hy * ease;
      }

      if (travelling || bent || leaning || m.dirty) {
        m.dirty = false;
        layout();
      }

      // The lettering leans after the field and eases back when it stops.
      if (!still) {
        const leanTo = {
          x: Math.max(-EMBLEM_MAX, Math.min(EMBLEM_MAX, m.speed.x * EMBLEM_LEAN)),
          y: Math.max(-EMBLEM_MAX, Math.min(EMBLEM_MAX, m.speed.y * EMBLEM_LEAN)),
        };
        const ease = 1 - Math.exp(-dt / 400);
        m.lean.x += (leanTo.x - m.lean.x) * ease;
        m.lean.y += (leanTo.y - m.lean.y) * ease;
        m.drift.x += STAR_DRIFT.x * dt;
        m.drift.y += STAR_DRIFT.y * dt;
        if (emblemRef.current) {
          // Centred by the `translate` its classes set; this rides on top.
          emblemRef.current.style.transform = `translate(${m.lean.x.toFixed(2)}px, ${m.lean.y.toFixed(2)}px) scale(${(0.94 + 0.06 * m.zoom).toFixed(4)})`;
        }
      }
      paintStars(now);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(build, 150);
    };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // A new pattern has new elements; place them before they are painted.
  useLayoutEffect(() => {
    motion.current.dirty = true;
  }, [grid]);

  // Dragging and wheeling. The press is taken on the field, the rest on the
  // window, so a drag that leaves the field or the window keeps going.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const m = motion.current;
    let pressed = false;
    let travelled = 0;
    let last = { x: 0, y: 0, t: 0 };

    const down = (e: PointerEvent) => {
      if (m.viewing || e.button !== 0) return;
      pressed = true;
      travelled = 0;
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      m.velocity = { x: 0, y: 0 };
    };
    const move = (e: PointerEvent) => {
      // A mouse anywhere over the page turns the view toward it. Held still
      // while a picture is open, so the field stays where it was brought to.
      if (e.pointerType === "mouse" && !m.viewing) {
        m.hoverTo = {
          x: -(e.clientX / window.innerWidth - 0.5) * 2 * HOVER_RANGE * window.innerWidth,
          y: -(e.clientY / window.innerHeight - 0.5) * 2 * HOVER_RANGE * window.innerHeight,
        };
      }
      if (!pressed) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      const dt = Math.max(1, e.timeStamp - last.t);
      last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      travelled += Math.hypot(dx, dy);
      if (!m.held && travelled > CLICK_SLOP) {
        m.held = true;
        root.dataset.grabbing = "";
        setTouched(true);
      }
      if (!m.held) return;
      m.target.x += dx / m.zoom;
      m.target.y += dy / m.zoom;
      m.velocity.x = m.velocity.x * 0.7 + ((dx / m.zoom) / dt) * 0.3;
      m.velocity.y = m.velocity.y * 0.7 + ((dy / m.zoom) / dt) * 0.3;
    };
    const up = (e: PointerEvent) => {
      if (!pressed) return;
      pressed = false;
      if (m.held) {
        // The click that follows a drag is the end of the drag, not a pick.
        m.suppressClick = true;
        window.setTimeout(() => (m.suppressClick = false), 0);
        if (e.timeStamp - last.t > FLING_WINDOW) m.velocity = { x: 0, y: 0 };
      }
      m.held = false;
      delete root.dataset.grabbing;
    };
    const wheel = (e: WheelEvent) => {
      if (m.viewing) return;
      e.preventDefault();
      m.target.x -= e.deltaX;
      m.target.y -= e.deltaY;
      setTouched(true);
    };

    const active = { passive: false } as AddEventListenerOptions;
    root.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    root.addEventListener("wheel", wheel, active);
    return () => {
      root.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      root.removeEventListener("wheel", wheel, active);
    };
  }, []);

  const open = (index: number) => {
    const m = motion.current;
    const g = grid;
    const el = tileRefs.current[index];
    if (m.suppressClick || m.viewing || !g || !el) return;
    const box = el.getBoundingClientRect();
    const img = el.querySelector("img");
    const item = g.tiles[index].item;
    setView({
      index,
      item,
      src: img?.currentSrc || item.src,
      from: { left: box.left, top: box.top, width: box.width, height: box.height },
      to: stageRect(item, window.innerWidth, window.innerHeight),
      phase: "in",
    });

    // Once the field has gone dark, bring it round so that this tile's place
    // is the middle of the screen: closing then lands it in the middle.
    window.setTimeout(() => {
      const shift = {
        x: (window.innerWidth / 2 - (box.left + box.width / 2)) / m.zoom,
        y: (window.innerHeight / 2 - (box.top + box.height / 2)) / m.zoom,
      };
      m.target.x += shift.x;
      m.target.y += shift.y;
      m.at = { ...m.target };
      m.velocity = { x: 0, y: 0 };
      m.dirty = true;
    }, FADE_MS);
  };

  const close = () => {
    setView((current) => {
      // Only a picture that has finished opening closes; mid-flight, the
      // field is still being brought round underneath it.
      if (!current || current.phase !== "open") return current;
      const el = tileRefs.current[current.index];
      const box = el?.getBoundingClientRect();
      const home = box
        ? { left: box.left, top: box.top, width: box.width, height: box.height }
        : current.from;
      return { ...current, from: home, phase: "out" };
    });
  };

  useEffect(() => {
    if (!view) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view]);

  // The flight. The picture is drawn at its open size and laid over the tile
  // with a transform, then let go to fly out; closing flies it back over the
  // tile's new place, and it is taken away once it is there.
  useLayoutEffect(() => {
    const el = flightRef.current;
    if (!el || !view) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const settle = () => {
      if (view.phase === "in") setView((v) => (v ? { ...v, phase: "open" } : v));
      if (view.phase === "out") setView(null);
    };
    if (view.phase === "open") return;
    if (still) {
      settle();
      return;
    }

    const flight = `transform ${FLIGHT_MS}ms ${FLIGHT_EASE}`;
    if (view.phase === "in") {
      el.style.transition = "none";
      el.style.transform = over(view.from, view.to);
      void el.offsetWidth;
      el.style.transition = flight;
      el.style.transform = "none";
    } else {
      el.style.transition = flight;
      el.style.transform = over(view.from, view.to);
    }
    const done = (e: TransitionEvent) => {
      if (e.target === el && e.propertyName === "transform") settle();
    };
    el.addEventListener("transitionend", done);
    return () => el.removeEventListener("transitionend", done);
  }, [view]);

  const dark = view !== null && view.phase !== "out";

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 touch-none overflow-hidden bg-void select-none cursor-grab data-[grabbing]:cursor-grabbing"
    >
      <h1 className="sr-only">Universe</h1>
      <canvas ref={starsRef} aria-hidden className="absolute inset-0 size-full" />

      {/* The lettering, faint behind the field (as the lion is behind the
          reference's). The static drawing is filled in ink; here the ink is
          set to white. */}
      <div
        ref={emblemRef}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 aspect-[418/309] w-[min(34vw,420px)] min-w-[220px] -translate-x-1/2 -translate-y-1/2 opacity-[0.09] [--color-ink:#fff]"
      >
        <CreatedToCreate animated={false} />
      </div>

      <div
        ref={fieldRef}
        className="absolute inset-0"
        style={{
          opacity: grid && !dark ? 1 : 0,
          transition: `opacity ${FADE_MS}ms ease`,
        }}
      >
        <div ref={planeRef} className="absolute top-1/2 left-1/2 [transform-style:preserve-3d]">
          {grid?.tiles.map((tile, i) => (
            <button
              key={i}
              ref={(el) => {
                tileRefs.current[i] = el;
              }}
              type="button"
              aria-label={tile.item.title}
              onClick={() => open(i)}
              className="group absolute top-0 left-0 block cursor-[inherit] will-change-transform [backface-visibility:hidden] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              style={{
                width: tile.w,
                height: tile.h,
                visibility: view?.index === i ? "hidden" : undefined,
              }}
            >
              {/* The whole picture, never cropped: on hover the tile grows
                  rather than the picture zooming inside it. */}
              <span
                className="absolute inset-0 block transition-transform duration-500 ease-out group-hover:scale-105"
                style={{ background: tile.item.background }}
              >
                <Image
                  src={tile.item.src}
                  alt=""
                  fill
                  draggable={false}
                  sizes={`${Math.ceil(Math.max(tile.w, tile.h) * 1.1)}px`}
                  quality={90}
                  className="pointer-events-none object-contain"
                />
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* The dark the bent edges sink into, as deep as the bend. */}
      <div
        ref={shadeRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,var(--color-void)_95%)]"
        style={{ opacity: 0 }}
      />

      <p
        aria-hidden
        className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 font-mono text-[12px] tracking-[0.02em] whitespace-nowrap text-white/50 uppercase transition-opacity duration-700"
        style={{ opacity: touched || view ? 0 : 1 }}
      >
        (Drag to explore)
      </p>

      {view ? (
        <div role="dialog" aria-modal aria-label={view.item.title} className="absolute inset-0 cursor-default">
          {/* A click on the dark around the picture closes it too. */}
          <button type="button" aria-hidden tabIndex={-1} onClick={close} className="absolute inset-0 cursor-default" />

          <div
            ref={flightRef}
            className="pointer-events-none absolute origin-top-left overflow-hidden"
            style={{
              background: view.item.background,
              left: view.to.left,
              top: view.to.top,
              width: view.to.width,
              height: view.to.height,
            }}
          >
            {/* The tile's own picture flies, since it is already loaded; the
                full-size one fades in over it once it is. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={view.src} alt="" className="absolute inset-0 size-full object-contain" />
            <Image
              src={view.item.src}
              alt={view.item.title}
              fill
              sizes="(min-width: 64rem) 50vw, 86vw"
              quality={90}
              className="object-contain opacity-0 transition-opacity duration-300"
              onLoad={(e) => e.currentTarget.classList.remove("opacity-0")}
            />
          </div>

          <button
            type="button"
            onClick={close}
            // Just above the picture rather than at the top of the window,
            // where the nav's role line runs across the middle.
            className="absolute left-1/2 -translate-x-1/2 bg-white px-3 py-2 font-sans text-[12px] leading-none font-semibold tracking-[0.02em] text-ink uppercase transition-opacity duration-300"
            style={{ top: view.to.top - CLOSE_ROOM, opacity: view.phase === "open" ? 1 : 0 }}
          >
            Close
          </button>

          <p
            className="absolute inset-x-4 text-center font-display text-[32px] leading-[1.1] normal-case text-white lg:text-[3.333vw]"
            style={{ top: view.to.top + view.to.height + 16 }}
          >
            <ScrambleText text={view.item.title} play={view.phase === "open"} />
          </p>
        </div>
      ) : null}
    </div>
  );
}
