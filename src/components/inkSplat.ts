/**
 * The ink splat the loading screen's lettering pools into, and the flood it
 * spreads out as — all geometry, no React, so LoadingScreen can redraw it on
 * every frame by setting attributes.
 *
 * Everything is in the splat's own units: centred on 0,0, with the body's
 * radius about 1. The caller places and scales it.
 *
 * The look is a splat of ink thrown down hard: a lumpy body, a few long
 * streaks that taper to a hair — one curling, one swelling into a bead along
 * its length — some short stubs, and spatter of every size, the far drops
 * drawn out along the way they flew. Fixed, so it is the same splat every
 * load.
 */

const TAU = Math.PI * 2;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const f = (n: number) => n.toFixed(4);

/** A stable 0–1 per index and purpose. */
function dice(i: number, salt: number) {
  let h = (i * 374761393 + salt * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/* ---- the body ----------------------------------------------------------- */

/** Rounded bulges where the ink pushed out, and notches where it held back. */
const LOBES = [
  { at: 4.08, amp: 0.22, w: 0.22 },
  { at: 0.35, amp: 0.18, w: 0.25 },
  { at: 1.3, amp: 0.12, w: 0.3 },
  { at: 2.5, amp: 0.2, w: 0.2 },
  { at: 3.3, amp: -0.08, w: 0.15 },
  { at: 4.9, amp: 0.16, w: 0.18 },
  { at: 5.6, amp: -0.1, w: 0.12 },
  { at: 1.9, amp: -0.07, w: 0.14 },
];

/** The body's edge at rest: its distance from the centre at angle `a`. */
export function bodyReach(a: number) {
  let k =
    1 +
    0.05 * Math.sin(2 * a + 0.3) +
    0.05 * Math.sin(3 * a + 1.1) +
    0.035 * Math.sin(5 * a + 2.3) +
    0.02 * Math.sin(8 * a + 0.4) +
    0.012 * Math.sin(13 * a + 4);
  for (const { at, amp, w } of LOBES) k += amp * Math.exp(-(wrap(a - at) ** 2) / (2 * w * w));
  return k * 0.88;
}

const POINTS = 180;

/** Any such edge as a smooth closed path (Catmull–Rom, as cubics). */
export function outline(edge: (a: number) => number) {
  const points = Array.from({ length: POINTS }, (_, i) => {
    const a = (i / POINTS) * TAU;
    const k = edge(a);
    return { x: k * Math.cos(a), y: k * Math.sin(a) };
  });
  const at = (i: number) => points[(i + POINTS) % POINTS];
  let d = `M${f(points[0].x)} ${f(points[0].y)}`;
  for (let i = 0; i < POINTS; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(p1.x + (p2.x - p0.x) / 6)} ${f(p1.y + (p2.y - p0.y) / 6)} ${f(p2.x - (p3.x - p1.x) / 6)} ${f(p2.y - (p3.y - p1.y) / 6)} ${f(p2.x)} ${f(p2.y)}`;
  }
  return `${d}Z`;
}

export const BODY = outline(bodyReach);

/** The body's nearest edge. */
export const BODY_INNER = Math.min(
  ...Array.from({ length: POINTS }, (_, i) => bodyReach((i / POINTS) * TAU)),
);

/* ---- the streaks -------------------------------------------------------- */

/**
 * Each streak leaves the body at angle `a` and runs `len` out, bending
 * sideways by `curve` (a share of its length, reached at the tip), from `w`
 * wide at the root to a hair, flaring where it leaves the body so the two
 * run together. `bead` swells it into a drop at that share of the way along.
 */
export const STREAKS = [
  { a: -1.45, len: 2.1, curve: 0.28, w: 0.11 },
  { a: 2.92, len: 2.7, curve: -0.04, w: 0.2 },
  { a: 0.95, len: 2.5, curve: -0.08, w: 0.09, bead: 0.78 },
  { a: -0.12, len: 2.3, curve: 0.03, w: 0.07 },
  { a: -2.0, len: 0.85, curve: 0.1, w: 0.14, bead: 0.9 },
  { a: -1.82, len: 0.95, curve: -0.2, w: 0.05 },
  { a: 3.6, len: 0.75, curve: 0.05, w: 0.16, bead: 0.88 },
  { a: 1.6, len: 0.7, curve: 0.1, w: 0.1 },
  { a: 0.5, len: 0.65, curve: -0.1, w: 0.12, bead: 0.9 },
];

type Streak = (typeof STREAKS)[number];

/** Where along a streak (0 → 1) a point is, and which way is across it there. */
function along({ a, len, curve }: Streak, t: number) {
  const dx = Math.cos(a);
  const dy = Math.sin(a);
  const r = 0.55 + len * t;
  const side = curve * len * t * t;
  // Its direction there: straight out, bending by twice the sideways rate.
  const tx = dx * len - dy * 2 * curve * len * t;
  const ty = dy * len + dx * 2 * curve * len * t;
  const m = Math.hypot(tx, ty) || 1;
  return { x: dx * r - dy * side, y: dy * r + dx * side, nx: -ty / m, ny: tx / m };
}

const STREAK_STEPS = 28;

/**
 * A streak drawn out to `grow` (0 → 1) of its length, and swollen by `swell`
 * — the ink bleeding wider as the flood comes through.
 */
export function streakPath(streak: Streak, grow: number, swell = 0) {
  if (grow <= 0) return "";
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= STREAK_STEPS; i++) {
    const t = (i / STREAK_STEPS) * grow;
    const { x, y, nx, ny } = along(streak, t);
    const r = 0.55 + streak.len * t;
    let w = streak.w * (1 - t) ** 0.9 + 0.012 + 0.14 * Math.exp(-(((r - 0.95) / 0.2) ** 2));
    if (streak.bead) w += streak.w * 1.4 * Math.exp(-(((t - streak.bead) / 0.05) ** 2));
    const half = (w * (1 + swell)) / 2;
    left.push(`${f(x + nx * half)} ${f(y + ny * half)}`);
    right.push(`${f(x - nx * half)} ${f(y - ny * half)}`);
  }
  return `M${left.join("L")}L${right.reverse().join("L")}Z`;
}

/* ---- the spatter -------------------------------------------------------- */

type Drop = { x: number; y: number; r: number; stretch: number; angle: number };

/**
 * Two beads flung on past the end of each long streak, then a scatter of
 * spatter: mostly specks, a few fat drops, the far ones drawn out along the
 * way they flew.
 */
export const DROPS: Drop[] = (() => {
  const drops: Drop[] = [];
  for (const streak of STREAKS) {
    if (streak.len < 2) continue;
    const tip = along(streak, 1);
    const out = Math.atan2(tip.y, tip.x);
    const dist = Math.hypot(tip.x, tip.y);
    [
      [0.16, 0.035],
      [0.34, 0.02],
    ].forEach(([gap, r]) =>
      drops.push({
        x: Math.cos(out) * (dist + gap),
        y: Math.sin(out) * (dist + gap),
        r,
        stretch: 1.8,
        angle: out,
      }),
    );
  }
  for (let i = 0; i < 34; i++) {
    const angle = dice(i, 11) * TAU;
    const dist = 1.25 + dice(i, 12) ** 1.6 * 2.4;
    drops.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      r: 0.012 + dice(i, 13) ** 3 * 0.075,
      stretch: 1 + dice(i, 14) ** 2 * 1.8 * Math.min(1, (dist - 1) / 1.5),
      angle,
    });
  }
  return drops;
})();

/**
 * A drop's ellipse once it has been thrown `out` (0 → 1) of the way from the
 * body's edge, and swollen by `swell`.
 */
export function dropAt(drop: Drop, out: number, swell = 0) {
  const dist = Math.hypot(drop.x, drop.y);
  const from = 0.85 / dist;
  const k = from + (1 - from) * out;
  return {
    cx: drop.x * k,
    cy: drop.y * k,
    rx: drop.r * drop.stretch * out * (1 + swell),
    ry: drop.r * out * (1 + swell),
    deg: (drop.angle * 180) / Math.PI,
  };
}

/* ---- the flood ---------------------------------------------------------- */

/**
 * How fast the edge runs out at angle `a`, relative to the rest: unevenly,
 * so it advances in fingers rather than as a ring, and fastest down the
 * streaks, which the ink follows like channels. Never below FLOOD_SLOWEST.
 */
export const FLOOD_SLOWEST = 0.4;
export function floodSpeed(a: number) {
  let s =
    1 +
    0.3 * Math.sin(3 * a + 1) +
    0.22 * Math.sin(5 * a + 4) +
    0.14 * Math.sin(9 * a + 2);
  for (const { a: at, len } of STREAKS) {
    s += Math.min(1, len / 2) * 0.6 * Math.exp(-(wrap(a - at) ** 2) / (2 * 0.14 * 0.14));
  }
  return Math.max(FLOOD_SLOWEST, s);
}

/** The body's edge once the flood has carried it `run` further out, at `t` seconds. */
export function floodReach(a: number, run: number, t: number) {
  return bodyReach(a) + run * floodSpeed(a) + 0.02 * run * Math.sin(5 * a + 3 * t);
}
