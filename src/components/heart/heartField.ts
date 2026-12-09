/**
 * The heart on Home's "Tech, with a little soul" (HomeServices), modelled as
 * a signed distance field rather than a mesh file: a few dozen rounded shapes
 * blended into one body, then meshed in the browser (heart.worker.ts).
 *
 * Units: the heart stands about 3.7 tall, its front facing +z.
 *
 * The parts, as the reference drawings marked them out:
 *   - the ventricles, one tapered body whose apex leans down and to the
 *     right, its lower-left wall one round convex curve;
 *   - the right auricle, a leaf lying over the front-left, its upper-right
 *     corner pointed, sitting on the ventricles with a soft crease;
 *   - the left auricle, a round lobe on the right under the pulmonary
 *     openings, flowing into the ventricles' right edge;
 *   - the superior vena cava rising from the right atrium, the aorta beside
 *     it arching over the top and back, its end turning into the body, and
 *     the pulmonary trunk growing out of the right ventricle, up and to the
 *     right, into two open ends.
 */

import { CatmullRomCurve3, Euler, Matrix4, Vector3 } from "three";

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** Round cone between two spheres (Inigo Quilez); segment `o` of the packed array `s`. */
function sdRC(px: number, py: number, pz: number, s: Float32Array, o: number) {
  const ax = s[o],
    ay = s[o + 1],
    az = s[o + 2];
  const bax = s[o + 3] - ax,
    bay = s[o + 4] - ay,
    baz = s[o + 5] - az;
  const r1 = s[o + 6],
    r2 = s[o + 7];
  const l2 = bax * bax + bay * bay + baz * baz,
    rr = r1 - r2,
    a2 = l2 - rr * rr,
    il2 = 1 / l2;
  const pax = px - ax,
    pay = py - ay,
    paz = pz - az;
  const y = pax * bax + pay * bay + paz * baz,
    z = y - l2;
  const xx = pax * l2 - bax * y,
    xy = pay * l2 - bay * y,
    xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz,
    y2 = y * y * l2,
    z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

type Ell = {
  cx: number;
  cy: number;
  cz: number;
  rx: number;
  ry: number;
  rz: number;
  m: number[];
};

function makeEll(
  c: [number, number, number],
  r: [number, number, number],
  rot: [number, number, number] = [0, 0, 0],
): Ell {
  const m = new Matrix4()
    .makeRotationFromEuler(new Euler(...rot))
    .transpose().elements;
  return { cx: c[0], cy: c[1], cz: c[2], rx: r[0], ry: r[1], rz: r[2], m };
}

/** Ellipsoid, approximate distance. */
function sdEll(px: number, py: number, pz: number, e: Ell) {
  const qx = px - e.cx,
    qy = py - e.cy,
    qz = pz - e.cz,
    m = e.m;
  const x = m[0] * qx + m[4] * qy + m[8] * qz;
  const y = m[1] * qx + m[5] * qy + m[9] * qz;
  const z = m[2] * qx + m[6] * qy + m[10] * qz;
  const ax = x / e.rx,
    ay = y / e.ry,
    az = z / e.rz,
    k0 = Math.sqrt(ax * ax + ay * ay + az * az);
  const bx = ax / e.rx,
    by = ay / e.ry,
    bz = az / e.rz,
    k1 = Math.sqrt(bx * bx + by * by + bz * bz);
  return k1 < 1e-6 ? -Math.min(e.rx, e.ry, e.rz) : (k0 * (k0 - 1)) / k1;
}

type Vessel = {
  seg: Float32Array;
  bnd: Float32Array;
  n: number;
  cx: number;
  cy: number;
  cz: number;
  R: number;
  open?: { E: Vector3; D: Vector3; hole: Float32Array };
};

/** A vessel: round cones along a Catmull-Rom curve through [x, y, z, radius] points, optionally open at its end. */
function makeVessel(
  pts: number[][],
  { open = false, wall = 0.055, step = 0.11 } = {},
): Vessel {
  const curve = new CatmullRomCurve3(
    pts.map((p) => V(p[0], p[1], p[2])),
    false,
    "centripetal",
  );
  const n = Math.max(4, Math.ceil(curve.getLength() / step));
  const radAt = (u: number) => {
    const f = u * (pts.length - 1),
      i = Math.min(pts.length - 2, Math.floor(f)),
      t = f - i;
    return pts[i][3] * (1 - t) + pts[i + 1][3] * t;
  };
  const seg = new Float32Array(n * 8),
    bnd = new Float32Array(n * 4);
  let prev = curve.getPointAt(0),
    pr = radAt(0);
  const lo = V(1e9, 1e9, 1e9),
    hi = V(-1e9, -1e9, -1e9);
  for (let i = 1; i <= n; i++) {
    const u = i / n,
      p = curve.getPointAt(u),
      r = radAt(u);
    seg.set([prev.x, prev.y, prev.z, p.x, p.y, p.z, pr, r], (i - 1) * 8);
    bnd.set(
      [
        (prev.x + p.x) / 2,
        (prev.y + p.y) / 2,
        (prev.z + p.z) / 2,
        prev.distanceTo(p) / 2 + Math.max(pr, r),
      ],
      (i - 1) * 4,
    );
    lo.min(p).min(prev);
    hi.max(p).max(prev);
    prev = p;
    pr = r;
  }
  const rMax = Math.max(...pts.map((p) => p[3]));
  const c = lo.clone().add(hi).multiplyScalar(0.5);
  const v: Vessel = {
    seg,
    bnd,
    n,
    cx: c.x,
    cy: c.y,
    cz: c.z,
    R: lo.distanceTo(hi) / 2 + rMax,
  };
  if (open) {
    const E = curve.getPointAt(1),
      D = curve.getTangentAt(1).normalize(),
      r = pts[pts.length - 1][3];
    const hole = new Float32Array([
      E.x - D.x * 0.2,
      E.y - D.y * 0.2,
      E.z - D.z * 0.2,
      E.x + D.x * 0.3,
      E.y + D.y * 0.3,
      E.z + D.z * 0.3,
      r - wall,
      r - wall,
    ]);
    v.open = { E, D, hole };
  }
  return v;
}

function sdVessel(px: number, py: number, pz: number, v: Vessel) {
  const dx = px - v.cx,
    dy = py - v.cy,
    dz = pz - v.cz;
  const lb = Math.sqrt(dx * dx + dy * dy + dz * dz) - v.R;
  if (lb > 0.35) return lb;
  let d = 1e9;
  const b = v.bnd;
  for (let i = 0; i < v.n; i++) {
    const o = i * 4,
      ex = px - b[o],
      ey = py - b[o + 1],
      ez = pz - b[o + 2];
    if (Math.sqrt(ex * ex + ey * ey + ez * ez) - b[o + 3] > d) continue;
    const s = sdRC(px, py, pz, v.seg, i * 8);
    if (s < d) d = s;
  }
  if (v.open) {
    const { E, D, hole } = v.open;
    d = smax(d, (px - E.x) * D.x + (py - E.y) * D.y + (pz - E.z) * D.z, 0.03);
    d = smax(d, -sdRC(px, py, pz, hole, 0), 0.025);
  }
  return d;
}

/* ---------- anatomy ---------- */

/** The ventricles' frame: base, apex, the long axis, its front and its side (the viewer's left). */
const B = V(0.06, -0.08, -0.05);
const Apex = V(0.66, -2.02, 0.27);
const ax = Apex.clone().sub(B).normalize();
const L = Apex.distanceTo(B);
const fr = V(0, 0, 1).sub(ax.clone().multiplyScalar(ax.z)).normalize();
const la = new Vector3().crossVectors(ax, fr).normalize();
const venCone = (() => {
  const s = [
    [-0.05, 0.84],
    [0.8, 1.1],
    [1.45, 0.9],
    [1.95, 0.38],
  ];
  const a = new Float32Array(24);
  for (let i = 0; i < 3; i++)
    a.set([s[i][0], 0, 0, s[i + 1][0], 0, 0, s[i][1], s[i + 1][1]], i * 8);
  return a;
})();
/** The interventricular groove's plane. */
const gB = -0.42;
const gN = la
  .clone()
  .multiplyScalar(Math.cos(gB))
  .add(fr.clone().multiplyScalar(Math.sin(gB)))
  .normalize();
const RV = makeEll([-0.12, -0.85, 0.42], [0.62, 0.7, 0.36], [0.2, 0, 0.15]);
const LVb = makeEll([-0.22, -1.25, 0.2], [0.46, 0.52, 0.42], [0, 0, 0.35]);

const RA = makeEll([-0.66, 0.18, -0.3], [0.3, 0.36, 0.34]);
const RAu = makeEll([-0.64, -0.16, 0.32], [0.4, 0.6, 0.36], [0.1, 0.25, -0.47]);
const RAc = makeEll([-0.38, 0.0, 0.46], [0.34, 0.26, 0.2], [0, 0, -0.6]);
const LA = makeEll([0.35, 0.25, -0.55], [0.6, 0.4, 0.45]);
const LAu = [
  makeEll([0.86, -0.06, 0.4], [0.42, 0.25, 0.26], [0, 0.2, -0.95]),
  makeEll([1.02, -0.3, 0.34], [0.16, 0.15, 0.15]),
  makeEll([0.68, 0.2, 0.44], [0.14, 0.13, 0.13]),
];
/** Closes the pocket behind the pulmonary trunk. */
const FILL = makeEll([0.55, 0.58, 0.0], [0.2, 0.16, 0.32]);
/** The atrioventricular groove on the front-left: where the ventricles stop under the right auricle. */
const P1 = V(-0.45, -0.4, 0.5);
const SN = V(0.81, -0.59, 0).normalize();

const aorta = makeVessel([
  [0.0, -0.15, 0.1, 0.31],
  [-0.2, 0.45, 0.2, 0.32],
  [-0.22, 0.85, 0.06, 0.3],
  [-0.05, 1.03, -0.15, 0.27],
  [0.3, 0.98, -0.35, 0.25],
  [0.42, 0.6, -0.5, 0.24],
  [0.4, 0.2, -0.48, 0.21],
  [0.34, -0.05, -0.22, 0.17],
  [0.3, -0.1, 0.0, 0.15],
]);
const br1 = makeVessel(
  [
    [-0.26, 0.92, -0.04, 0.135],
    [-0.27, 1.3, -0.05, 0.13],
    [-0.28, 1.58, -0.06, 0.125],
  ],
  { open: true },
);
const br2 = makeVessel(
  [
    [-0.03, 0.98, -0.17, 0.135],
    [-0.03, 1.3, -0.18, 0.13],
    [-0.03, 1.56, -0.19, 0.125],
  ],
  { open: true },
);
const svc = makeVessel(
  [
    [-0.66, 0.1, -0.12, 0.3],
    [-0.62, 0.7, -0.12, 0.29],
    [-0.58, 1.0, -0.1, 0.23],
    [-0.57, 1.2, -0.08, 0.17],
    [-0.57, 1.62, -0.07, 0.16],
  ],
  { open: true },
);
const pt = makeVessel(
  [
    [0.15, -0.5, 0.5, 0.29],
    [0.25, 0.0, 0.6, 0.28],
    [0.4, 0.46, 0.52, 0.24],
    [0.62, 0.64, 0.46, 0.155],
    [0.9, 0.62, 0.42, 0.14],
  ],
  { open: true },
);
const pa2 = makeVessel(
  [
    [0.5, 0.4, 0.48, 0.15],
    [0.72, 0.43, 0.45, 0.14],
    [0.98, 0.42, 0.42, 0.13],
  ],
  { open: true },
);

export function sdf(x: number, y: number, z: number) {
  // the ventricles: a tapered body of revolution, flattened front to back
  const qx = x - B.x,
    qy = y - B.y,
    qz = z - B.z;
  const t = qx * ax.x + qy * ax.y + qz * ax.z;
  const lf = qx * fr.x + qy * fr.y + qz * fr.z;
  const ll = qx * la.x + qy * la.y + qz * la.z;
  const rad = Math.sqrt(ll * ll + (lf / 0.8) * (lf / 0.8));
  let v = 1e9;
  for (let i = 0; i < 3; i++) {
    const s = sdRC(t, rad, 0, venCone, i * 8);
    if (s < v) v = s;
  }
  v *= 0.8;
  v = smin(v, sdEll(x, y, z, RV), 0.3);
  v = smin(v, sdEll(x, y, z, LVb), 0.35);
  v = smax(v, (x + 0.56) * -0.6 + (y + 1.83) * -0.8 - 0.22, 0.6);
  const tn = t / L,
    gd = qx * gN.x + qy * gN.y + qz * gN.z;
  v +=
    0.05 *
    Math.exp(-(gd * gd) / 0.012) *
    Math.max(0, Math.min(1, lf * 2.5)) *
    Math.max(
      0,
      Math.sin(Math.PI * Math.min(1, Math.max(0, (tn + 0.02) / 0.95))),
    );
  const sg = (x - P1.x) * SN.x + (y - P1.y) * SN.y + (z - P1.z) * SN.z;
  v = smax(v, -sg, 0.14);
  // the pulmonary trunk grows out of the right ventricle
  let d = smin(
    v,
    smin(sdVessel(x, y, z, pt), sdVessel(x, y, z, pa2), 0.05),
    0.16,
  );
  // the right atrium, its auricle and the superior vena cava
  const ra = smin(
    smin(
      sdEll(x, y, z, RA),
      smin(sdEll(x, y, z, RAu), sdEll(x, y, z, RAc), 0.26),
      0.15,
    ),
    sdVessel(x, y, z, svc),
    0.12,
  );
  d = smin(d, ra, 0.085);
  d = smin(d, sdEll(x, y, z, LA), 0.15);
  d = smin(d, sdEll(x, y, z, FILL), 0.1);
  let lau = smin(
    smin(sdEll(x, y, z, LAu[0]), sdEll(x, y, z, LAu[1]), 0.06),
    sdEll(x, y, z, LAu[2]),
    0.06,
  );
  lau += 0.003 * Math.sin(y * 34 + x * 6);
  d = smin(d, lau, 0.09);
  // the aorta and its two upper branches
  const ao = smin(
    smin(sdVessel(x, y, z, aorta), sdVessel(x, y, z, br1), 0.06),
    sdVessel(x, y, z, br2),
    0.06,
  );
  return smin(d, ao, 0.05);
}

/** What the surface shader needs to lay its lines and pores out on the body. */
/**
 * The five open ends: the aorta's two branches and the superior vena cava on
 * top, and the pulmonary artery's two ends on the right. Where each is and
 * which way it points.
 */
export const openings = [br1, br2, svc, pt, pa2].map((v) => ({
  at: v.open!.E.clone(),
  dir: v.open!.D.clone(),
}));

export const heartFrame = {
  B,
  ax,
  fr,
  la,
  L,
  gN,
  P1,
  SN,
  /** The aortic arch, as a ring: its centre, the in-plane direction towards the descending side, and its radius. */
  archCenter: V(0.1, 0.55, -0.2),
  archDir: V(0.76, 0, -0.65).normalize(),
  archRadius: 0.5,
};

export type HeartBuffers = {
  position: Float32Array;
  normal: Float32Array;
  /** Ambient occlusion per vertex, 0–1, from the field. */
  ao: Float32Array;
  index: Uint32Array;
};

/**
 * The surface by surface nets on a narrow-band grid of cell `h`, each vertex
 * pulled onto the surface, its normal from the field's gradient and an
 * ambient-occlusion term from sampling the field along it.
 */
export function buildHeart(h = 0.025): HeartBuffers {
  const o = V(-1.55, -2.25, -1.45);
  const nx = Math.ceil(3.12 / h) + 1,
    ny = Math.ceil(4.32 / h) + 1,
    nz = Math.ceil(2.72 / h) + 1;
  const N = nx * ny * nz,
    F = new Float32Array(N);
  const C = 4;
  const cx = Math.ceil(nx / C) + 1,
    cy = Math.ceil(ny / C) + 1,
    cz = Math.ceil(nz / C) + 1;
  const coarse = new Float32Array(cx * cy * cz);
  for (let k = 0; k < cz; k++)
    for (let j = 0; j < cy; j++)
      for (let i = 0; i < cx; i++)
        coarse[i + cx * (j + cy * k)] = sdf(
          o.x + i * C * h,
          o.y + j * C * h,
          o.z + k * C * h,
        );
  const band = C * h * 2.2;
  for (let k = 0; k < nz; k++) {
    const z = o.z + k * h,
      kc = Math.round(k / C);
    for (let j = 0; j < ny; j++) {
      const y = o.y + j * h,
        jc = Math.round(j / C);
      for (let i = 0; i < nx; i++) {
        const c = coarse[Math.round(i / C) + cx * (jc + cy * kc)];
        F[i + nx * (j + ny * k)] =
          Math.abs(c) > band ? c : sdf(o.x + i * h, y, z);
      }
    }
  }
  const id = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const cell = new Int32Array(N).fill(-1);
  const pos: number[] = [];
  const E = [
    [0, 1],
    [2, 3],
    [4, 5],
    [6, 7],
    [0, 2],
    [1, 3],
    [4, 6],
    [5, 7],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
  ];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        let m = 0;
        for (let b = 0; b < 8; b++) {
          const v = F[id(i + (b & 1), j + ((b >> 1) & 1), k + ((b >> 2) & 1))];
          cv[b] = v;
          if (v < 0) m |= 1 << b;
        }
        if (m === 0 || m === 255) continue;
        let sx = 0,
          sy = 0,
          sz = 0,
          c = 0;
        for (const [a, b] of E) {
          const va = cv[a],
            vb = cv[b];
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          sx += (a & 1) + ((b & 1) - (a & 1)) * t;
          sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
          sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t;
          c++;
        }
        cell[id(i, j, k)] = pos.length / 3;
        pos.push(
          o.x + (i + sx / c) * h,
          o.y + (j + sy / c) * h,
          o.z + (k + sz / c) * h,
        );
      }
  const idx: number[] = [];
  const P = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const v0 = F[id(i, j, k)];
        for (let d = 0; d < 3; d++) {
          const e = P[d],
            v1 = F[id(i + e[0], j + e[1], k + e[2])];
          if (v0 < 0 === v1 < 0) continue;
          const u = P[(d + 1) % 3],
            w = P[(d + 2) % 3];
          const a = cell[id(i - u[0] - w[0], j - u[1] - w[1], k - u[2] - w[2])];
          const b = cell[id(i - w[0], j - w[1], k - w[2])];
          const c = cell[id(i, j, k)];
          const dd = cell[id(i - u[0], j - u[1], k - u[2])];
          if (a < 0 || b < 0 || c < 0 || dd < 0) continue;
          if (v0 < 0) idx.push(a, b, c, a, c, dd);
          else idx.push(a, c, b, a, dd, c);
        }
      }
  const n = pos.length / 3;
  const position = new Float32Array(pos),
    normal = new Float32Array(n * 3),
    ao = new Float32Array(n);
  const e = 0.004;
  const grad = (x: number, y: number, z: number): [number, number, number] => {
    const a = sdf(x + e, y - e, z - e),
      b = sdf(x - e, y - e, z + e),
      c = sdf(x - e, y + e, z - e),
      d = sdf(x + e, y + e, z + e);
    const gx = a - b - c + d,
      gy = -a - b + c + d,
      gz = -a + b - c + d,
      l = Math.hypot(gx, gy, gz) || 1;
    return [gx / l, gy / l, gz / l];
  };
  for (let i = 0; i < n; i++) {
    let x = position[i * 3],
      y = position[i * 3 + 1],
      z = position[i * 3 + 2];
    {
      const g = grad(x, y, z),
        s = sdf(x, y, z);
      x -= g[0] * s;
      y -= g[1] * s;
      z -= g[2] * s;
    }
    const g = grad(x, y, z);
    position[i * 3] = x;
    position[i * 3 + 1] = y;
    position[i * 3 + 2] = z;
    normal.set(g, i * 3);
    let occ = 0,
      sc = 1;
    for (let s = 1; s <= 4; s++) {
      const hh = 0.02 + 0.08 * s;
      occ += (hh - sdf(x + g[0] * hh, y + g[1] * hh, z + g[2] * hh)) * sc;
      sc *= 0.75;
    }
    let wide = 0;
    for (let s = 1; s <= 2; s++) {
      const hh = 0.25 * s;
      wide +=
        Math.max(0, hh - sdf(x + g[0] * hh, y + g[1] * hh, z + g[2] * hh)) / hh;
    }
    ao[i] =
      Math.max(0.42, Math.min(1, 1 - 1.15 * occ)) * (1 - (0.14 * wide) / 2);
  }
  return { position, normal, ao, index: new Uint32Array(idx) };
}
