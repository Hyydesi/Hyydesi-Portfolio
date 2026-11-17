// The payment flow as one timeline. render(t) sets every style from t alone.
// Motion follows the two reference recordings:
//   1 · amount entry: zoom in on the amount, each digit rises from below the line
//       (grey, then white) while the others slide over; zoom out; swipe the knob
//       across with a glowing trail; the screen blurs and an orange light sweeps from
//       the bottom edge right out past the top, and the confirm screen is left behind it.
//   2 · confirm: tap, and a shockwave swells slowly up from the bottom: a huge dome whose
//       rim burns orange → white-pink → magenta → violet → blue, refracting what it passes
//       over (text splits into rainbow streaks) and dimming what it has swallowed; once it
//       has left past the top the sheet shoots up; Processing…;
//       a dust ring, then a second shockwave, green, bursts out from the icon across the
//       whole screen and carries the sheet into Sent; the content blurs
//       as it passes, the sheet's edge glows green.

// ---------- geometry ----------
// ?plate: the /work/product-design plate instead of the white square — 573.18 × 374
// on #f8f8f8, the phone 322.82 tall with its top 28.88 down, centred, where
// scripts/product-clip.py stands every phone — for cutting into the site's files.
const PLATE = new URLSearchParams(location.search).has('plate');
const S = 1.03;                      // screen points → canvas px
const RIM = 5, BEZ = 12, SCR_R = 60; // metal rim, black bezel, screen corner radius (canvas px)
const SW = 430 * S, SH = 932 * S;
const PW = SW + 2 * (RIM + BEZ), PH = SH + 2 * (RIM + BEZ);
const PU = PH / 322.82;              // canvas px per plate unit
const W = PLATE ? 2 * Math.round(573.18 * PU / 2) : 1080, H = PLATE ? 2 * Math.round(374 * PU / 2) : 1080;
const PX = (W - PW) / 2, PY = PLATE ? 28.88 * PU : (H - PH) / 2;
const $ = id => document.getElementById(id);
if (PLATE) {
  const ground = '#f8f8f8';
  for (const el of [document.documentElement, document.body, $('canvas'), $('cam')]) Object.assign(el.style, { width: W + 'px', height: H + 'px', background: ground });
  $('cam').style.background = 'none';
}
Object.assign($('phone').style, { left: PX + 'px', top: PY + 'px', width: PW + 'px', height: PH + 'px', padding: RIM + 'px', borderRadius: (SCR_R + BEZ + RIM) + 'px' });
Object.assign($('bezel').style, { padding: BEZ + 'px', borderRadius: (SCR_R + BEZ) + 'px' });
$('screenClip').style.borderRadius = SCR_R + 'px';
$('screen').style.transform = `scale(${S})`;
document.querySelectorAll('.btn-side').forEach(b => {
  b.style.width = '5px'; b.style.top = (+b.dataset.y * S / 1.0) + 'px'; b.style.height = (+b.dataset.h * S) + 'px';
  b.style[b.dataset.side === 'L' ? 'left' : 'right'] = '-2.5px';
});
const toCanvas = (x, y) => [PX + RIM + BEZ + x * S, PY + RIM + BEZ + y * S];

// ---------- easing ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, p) => a + (b - a) * p;
const eIO = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const eOut = p => 1 - Math.pow(1 - p, 3);
const eOut5 = p => 1 - Math.pow(1 - p, 5);
const eIn = p => p * p * p;
const eSm = p => p * p * p * (p * (6 * p - 15) + 10);             // smootherstep: soft start and landing
const eBack = (p, s = 1.5) => 1 + (s + 1) * Math.pow(p - 1, 3) + s * Math.pow(p - 1, 2);
const bell = (t, a, b) => Math.sin(Math.PI * seg(t, a, b));
const pulse = (t, at, up = .06, down = .3) => t < at ? 0 : (t < at + up ? (t - at) / up : Math.max(0, 1 - (t - at - up) / down));
const blurF = (b, extra = '') => (b > .05 ? `blur(${b.toFixed(2)}px) ` : '') + extra || 'none';

// ---------- timeline (seconds) ----------
const T = {
  zoomIn: [0.5, 1.3],
  keys: [[1.5, '1'], [1.88, '0'], [2.26, '.'], [2.64, '0'], [3.02, '0']],
  zoomOut: [3.35, 4.1],
  swipeTouch: 4.3, swipe: [4.45, 5.1], swipeLift: 5.25,
  stream: [5.2, 7.55],         // blur, then the light's front glides bottom → top, its tail follows it out
  confirmIn: 6.75,
  confirmTap: 8.25,
  wave: [8.31, 9.27],          // the dome's rim: from just below the bottom edge to past the top;
                               // the Sending screen is already there inside it
  burst: 12.45,                // Processing… holds ~3.3 s
  end: 15.15,
};
const ZOOM = 1.6, FOCUS = [215, 300];

// ---------- keypad ----------
const KEYS = ['1','2','3','4','5','6','7','8','9','.','0','del'];
const KEY_Y = [543, 603, 664, 724], KEY_X = [24, 154, 284];
const keyEls = {};
KEYS.forEach((k, i) => {
  const el = document.createElement('div');
  el.className = 'key';
  el.style.left = KEY_X[i % 3] + 'px'; el.style.top = KEY_Y[(i / 3) | 0] + 'px';
  el.innerHTML = k === 'del'
    ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M10.72 9.84L13.28 12.4M13.28 12.4L15.84 14.96M13.28 12.4L15.84 9.84M13.28 12.4L10.72 14.96M7.22 18.8L20.32 18.8C21.03 18.8 21.6 18.23 21.6 17.52V7.28C21.6 6.57 21.03 6 20.32 6L7.22 6L2.85 11.8C2.58 12.15 2.58 12.65 2.85 13L7.22 18.8Z" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    : k;
  $('keys').appendChild(el); keyEls[k] = el;
});
const keyCenter = k => { const i = KEYS.indexOf(k); return [KEY_X[i % 3] + 61, KEY_Y[(i / 3) | 0] + 26]; };

// ---------- amount ----------
const amtEl = $('amt');
const meas = document.createElement('span');
meas.className = 'ch'; meas.style.visibility = 'hidden'; amtEl.appendChild(meas);
const cw = {};
let UNIT_W = 41;
const GAP = 10;
function layout(str) {
  const xs = []; let x = 0;
  for (const c of str) { xs.push(x); x += cw[c]; }
  const total = x + GAP + UNIT_W, left = 215 - total / 2;
  return { xs: xs.map(v => v + left), unit: left + x + GAP };
}
const MAXC = 6, PH_STR = '0.00';
const chEls = [], phEls = [];
for (let i = 0; i < MAXC; i++) { const s = document.createElement('span'); s.className = 'ch'; amtEl.appendChild(s); chEls.push(s); }
for (let i = 0; i < PH_STR.length; i++) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = PH_STR[i]; amtEl.appendChild(s); phEls.push(s); }
const unitEl = document.createElement('span');
unitEl.className = 't'; unitEl.textContent = 'USDT';
Object.assign(unitEl.style, { top: '24px', fontSize: '16px', lineHeight: '24px', fontWeight: 500, color: '#ff723b' });
amtEl.appendChild(unitEl);
let phLayout;

$('sub').innerHTML = `
  <svg id="approx" class="abs" style="top:4px" width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="8" fill="#212121"/><path d="M5.2 7.12V6H10.8V7.12H5.2ZM5.2 10V8.88H10.8V10H5.2Z" fill="#AEAEAE"/></svg>
  <div class="abs" style="top:0; height:24px; overflow:hidden; left:0; width:430px" id="usdClip">
    <span id="usdA" class="t" style="top:0; font-size:16px; line-height:24px; font-weight:600; color:#848484"></span>
    <span id="usdB" class="t" style="top:0; font-size:16px; line-height:24px; font-weight:600; color:#848484"></span>
  </div>
  <svg id="swap" class="abs" style="top:4px" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#848484" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.97 4.48L4.49 2L2.01 4.48M4.48 14V2M9.03 11.52L11.51 14L13.99 11.52M11.52 2V14"/></svg>`;
const usdVal = n => n === 0 ? '$0' : n === 1 ? '$1' : '$10';
const usdW = {};

function init() {
  '0123456789.,'.split('').forEach(c => { meas.textContent = c; cw[c] = meas.getBoundingClientRect().width / S; });
  UNIT_W = unitEl.getBoundingClientRect().width / S;
  phLayout = layout(PH_STR);
  ['$0', '$1', '$10'].forEach(s => { const el = $('usdA'); el.textContent = s; usdW[s] = el.getBoundingClientRect().width / S; });
  return { font: getComputedStyle(meas).fontFamily, zero: cw['0'] };
}
window.init = init;

// ---------- particles ----------
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const ICON = [205, 57];   // icon centre in sheet coords
const gdust = [];  // ring of dust round the icon before the burst
for (let i = 0; i < 60; i++) {
  const el = document.createElement('div'); el.className = 'gspark';
  const s = 1 + rnd() * 2; el.style.width = el.style.height = s + 'px';
  const a = rnd() * 6.283, r = 34 + rnd() * 46;
  $('gsparks').appendChild(el); gdust.push({ el, a, r, ph: rnd() * 6.28, sp: 10 + rnd() * 12, spin: .6 + rnd() * .8 });
}

// ---------- shockwaves (ripple distortion) ----------
// A shockwave is a circle swelling out from a centre. Behind its rim a wide band of the
// screen is refracted — pulled towards the centre, so it bulges and stretches — and the
// #ripF filter samples red, green and blue at three different reaches, so the folds
// split into rainbow streaks. The field goes to a displacement map (R = x, G = y) at half
// resolution; the rim's colour bands go to #glint (heavily blurred, screen-blended) and
// the dust inside to #dustCv.
//   1 · the confirm wave: a dome centred below the screen, swelling slowly up through it.
//   2 · the success wave: bursts out of the sheet's icon, green.
const MAXD = 130, GW = 215, GH = 466;
const mapCv = document.createElement('canvas'); mapCv.width = GW; mapCv.height = GH;
const mapCtx = mapCv.getContext('2d'), mapImg = mapCtx.createImageData(GW, GH);
const glCtx = $('glint').getContext('2d'), glImg = glCtx.createImageData(GW, GH);
const edCtx = $('edgeCv').getContext('2d'), edImg = edCtx.createImageData(GW, GH);
const duCtx = $('dustCv').getContext('2d');
const wdust = [];
for (let i = 0; i < 120; i++) wdust.push({ x: rnd() * 430, y: rnd() * 932, s: .6 + rnd() * 1.2, ph: rnd() * 6.28, sp: 5 + rnd() * 9 });
let mapUrl = '';
const gau = (s, c, w) => Math.exp(-(((s - c) / w) ** 2));
// Siri-like colouring: one soft glow hugging the rim, its hue flowing ALONG the rim
// (and drifting with time), plus a fainter haze further in with the hues shifted, so
// the colours melt into each other. #glint blurs it all heavily.
const PAL_CONFIRM = [[255, 138, 60], [255, 78, 170], [160, 92, 255], [64, 132, 255], [80, 214, 255], [255, 110, 150]];
// the aftershock along the Sending screen's edges keeps to a narrow, cool range
const EDGE_CONFIRM = [[150, 118, 255], [108, 146, 255], [176, 124, 255], [124, 134, 255]];
const PAL_SENT = [[140, 255, 190], [40, 222, 112], [28, 200, 180], [180, 255, 130], [60, 230, 150]];
const hueAt = (pal, u) => {
  u = ((u % 1) + 1) % 1 * pal.length;
  const i = Math.floor(u), f = u - i, A = pal[i], B = pal[(i + 1) % pal.length], e = f * f * (3 - 2 * f);
  return [lerp(A[0], B[0], e), lerp(A[1], B[1], e), lerp(A[2], B[2], e)];
};
function wave(t) {
  const [w0, w1] = T.wave;
  const p = seg(t, w0, w1);
  const e = 1 - Math.pow(1 - p, 2.2);                                   // a hard punch up from the bottom, easing out
  const R = lerp(230, 980, e);
  const rimY = lerp(990, -340, e);
  // as it leaves past the top, the screen's own edges catch the glow, then let it go
  const edge = eSm(seg(t, w1 - .25, w1)) * (1 - eSm(seg(t, w1 + .05, w1 + .6)));   // a brief aftershock along the edges
  return { p, R, cx: 215, cy: rimY + R, I: Math.min(1, p / .07) * (1 - seg(p, .78, 1)),
    amp: 108, band: 320, pal: PAL_CONFIRM, epal: EDGE_CONFIRM, glow: 1, dome: true, edge, on: (p > 0 && p < 1) || edge > 0 };
}
function wave2(t) {
  const p = seg(t, T.burst + .05, T.burst + 1.3);
  const R = lerp(12, 1000, eOut(p));                                    // a blast: fast out, then easing
  const edge = .7 * eSm(seg(t, T.burst + .45, T.burst + .7)) * (1 - eSm(seg(t, T.burst + .75, T.burst + 1.3)));
  return { p, R, cx: 215, cy: 462 + ICON[1], I: Math.min(1, p / .06) * (1 - seg(p, .5, 1)),
    amp: 70, band: 240, pal: PAL_SENT, epal: PAL_SENT, glow: .8, dome: false, edge, on: (p > 0 && p < 1) || edge > 0 };
}
// signed distance inside the screen's rounded rect (430 × 932, corner 58)
const edgeDist = (x, y) => {
  const qx = Math.abs(x - 215) - (215 - 58), qy = Math.abs(y - 466) - (466 - 58);
  return 58 - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0));
};
function waveField(t, w) {
  const md = mapImg.data, gd = glImg.data, B = w.band;
  for (let gy = 0; gy < GH; gy++) for (let gx = 0; gx < GW; gx++) {
    const x = gx * 2 + 1, y = gy * 2 + 1;
    const vx = x - w.cx, vy = y - w.cy, d = Math.max(.001, Math.hypot(vx, vy));
    const s = w.R - d;                                     // depth inside the rim
    const nx = vx / d, ny = vy / d;
    const ang = Math.atan2(vx, -vy);                       // 0 at the top
    // refraction: a deep swell behind the rim, a trough just outside it
    let band = 0;
    if (s > 0 && s < B) band = Math.pow(Math.sin(Math.PI * s / B), .8) * (1 + .35 * Math.sin(Math.PI * 3 * s / B));
    else if (s <= 0 && s > -50) band = -.4 * Math.sin(Math.PI * -s / 50);
    const m = w.amp * band * w.I * Math.min(1, w.R / 240) * (1 + .08 * Math.sin(ang * 5 + t * 3.2));
    const i = (gy * GW + gx) * 4;
    md[i] = 128 + 127 * clamp(-nx * m / MAXD, -1, 1); md[i + 1] = 128 + 127 * clamp(-ny * m / MAXD, -1, 1); md[i + 2] = 128; md[i + 3] = 255;
    // the glow: hue by angle round the centre, drifting
    const u = ang / 6.2832 + t * .22;
    const rim = w.I * (gau(s, 6, 58) + .1 * gau(s, -30, 40));
    const haze = w.I * .38 * gau(s, 120, 120);
    const [r1, g1, b1] = hueAt(w.pal, u), [r2, g2, b2] = hueAt(w.pal, u + .33);
    let r = r1 * rim + r2 * haze, g = g1 * rim + g2 * haze, b = b1 * rim + b2 * haze;
    // the aftershock: a thin glow hugging the screen's edges, swelling inwards in a few
    // soft bulges that travel round the edge — drawn to #edgeCv, which is only lightly blurred
    let er = 0, eg = 0, eb = 0;
    if (w.edge > 0) {
      const pa = Math.atan2(x - 215, -(y - 466)) / 6.2832;
      const sw = .5 + .5 * Math.sin(6.2832 * (pa * 3 + t * .35)), sw2 = .5 + .5 * Math.sin(6.2832 * (pa * 5 - t * .5) + 1.3);
      const reach = 4 + 26 * sw * sw * sw + 9 * sw2 * sw2;          // how far in the glow swells here
      const ed = edgeDist(x, y);
      const ek = w.edge * Math.exp(-Math.max(0, ed - reach) / 9) * (ed > -2 ? 1 : 0);
      [er, eg, eb] = hueAt(w.epal, pa - t * .25).map(c => c * ek * 1.1);
    }
    r *= w.glow; g *= w.glow; b *= w.glow;
    const mx = Math.max(r, g, b, 1e-6), a = Math.min(1, mx / 255);
    gd[i] = 255 * r / mx; gd[i + 1] = 255 * g / mx; gd[i + 2] = 255 * b / mx; gd[i + 3] = 255 * a;
    const ex = Math.max(er, eg, eb, 1e-6), ea = Math.min(1, ex / 255);
    const ed_ = edImg.data;
    ed_[i] = 255 * er / ex; ed_[i + 1] = 255 * eg / ex; ed_[i + 2] = 255 * eb / ex; ed_[i + 3] = 255 * ea;
  }
  mapCtx.putImageData(mapImg, 0, 0);
  glCtx.putImageData(glImg, 0, 0);
  edCtx.putImageData(edImg, 0, 0);
  // dust hanging in what the dome has swallowed
  duCtx.clearRect(0, 0, GW, GH);
  if (!w.dome) return;
  for (const o of wdust) {
    const s = w.R - Math.hypot(o.x - w.cx, o.y - w.cy);
    if (s < 60) continue;
    const a = .45 * w.I * Math.min(1, (s - 60) / 90) * (.45 + .55 * Math.sin(o.ph + t * o.sp));
    if (a <= .02) continue;
    duCtx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
    duCtx.beginPath(); duCtx.arc(o.x / 2, o.y / 2, o.s / 2 + .5, 0, 6.283); duCtx.fill();
  }
}
function applyRipple(t) {
  const w1 = wave(t), w2 = wave2(t), w = w1.on ? w1 : w2, on = w.on;
  const warp = w.p > 0 && w.p < 1;
  if (on) waveField(t, w);
  $('rip').style.filter = warp ? 'url(#ripF)' : 'none';
  $('glint').style.display = $('dustCv').style.display = $('edgeCv').style.display = on ? 'block' : 'none';
  if (!on) return null;
  const url = mapCv.toDataURL('image/png');
  if (url === mapUrl) return null;
  mapUrl = url;
  // let the map decode before the frame is captured
  const img = new Image(); img.src = url;
  return img.decode().then(() => { $('ripMap').setAttribute('href', url); return new Promise(r => setTimeout(r, 30)); });
}

// ---------- render ----------
function render(t) {
  // camera
  const kz = eIO(seg(t, ...T.zoomIn)) * (1 - eIO(seg(t, ...T.zoomOut)));
  const sc = 1 + (ZOOM - 1) * kz;
  const [fx, fy] = toCanvas(...FOCUS);
  const tx = lerp(fx, W / 2, kz) - sc * fx, ty = lerp(fy, H * .5, kz) - sc * fy;
  $('cam').style.transform = `translate(${tx}px, ${ty}px) scale(${sc})`;

  // ===== 1 · typing: each new digit rises into the line from below =====
  const typed = T.keys.filter(([at]) => t >= at);
  const n = typed.length, str = typed.map(k => k[1]).join('');
  const last = n ? typed[n - 1][0] : 0;
  const slide = n ? eOut(seg(t, last, last + .3)) : 1;          // the others sliding over
  const rise = n ? eOut5(seg(t, last, last + .26)) : 1;         // the new one rising
  const whiten = n ? eOut(seg(t, last + .04, last + .34)) : 1;
  const cur = layout(str || PH_STR);
  const prev = n > 1 ? layout(str.slice(0, -1)) : phLayout;
  for (let i = 0; i < MAXC; i++) {
    const el = chEls[i];
    if (i >= n) { el.style.opacity = 0; continue; }
    el.textContent = str[i];
    let x = cur.xs[i], y = 0, g = 0;
    if (i < n - 1) x = lerp(prev.xs[i], cur.xs[i], slide);
    else { y = 62 * (1 - rise); g = 1 - whiten; }
    el.style.opacity = 1;
    const c = Math.round(lerp(255, 120, g));
    el.style.color = `rgb(${c},${c},${c})`;
    el.style.transform = `translate(${x}px, ${y}px)`;
  }
  // the placeholder drops out as the first digit comes up
  const phOut = n === 0 ? 0 : eOut(seg(t, T.keys[0][0], T.keys[0][0] + .2));
  phEls.forEach((el, i) => { el.style.opacity = .3 * (1 - phOut); el.style.transform = `translate(${phLayout.xs[i]}px, ${-30 * phOut}px)`; });
  unitEl.style.left = (n ? lerp(prev.unit, cur.unit, slide) : phLayout.unit) + 'px';

  // ≈ $x line, the value rolls up the same way
  const vNow = usdVal(Math.min(n, 2)), vPrev = usdVal(Math.max(0, Math.min(n - 1, 2)));
  const changed = vNow !== vPrev;
  const q = n ? eOut5(seg(t, last, last + .26)) : 1;
  const w = lerp(usdW[vPrev], usdW[vNow], changed ? eOut(seg(t, last, last + .3)) : 1);
  const left = 215 - (16 + 6 + w + 6 + 16) / 2;
  $('approx').style.left = left + 'px';
  const A = $('usdA'), B = $('usdB');
  A.textContent = vNow; A.style.left = (left + 22) + 'px'; A.style.transform = `translateY(${changed ? 24 * (1 - q) : 0}px)`;
  B.textContent = vPrev; B.style.left = (left + 22) + 'px'; B.style.opacity = changed ? 1 : 0; B.style.transform = `translateY(${-24 * q}px)`;
  $('swap').style.left = (left + 22 + w + 6) + 'px';

  // key presses
  KEYS.forEach(k => { keyEls[k].style.background = 'rgba(255,255,255,.08)'; keyEls[k].style.transform = 'none'; });
  T.keys.forEach(([at, k]) => {
    const h = pulse(t, at, .05, .3);
    if (h > 0) { const el = keyEls[k]; el.style.background = `rgba(255,255,255,${.08 + .16 * h})`; el.style.transform = `scale(${1 - .045 * h})`; }
  });

  // swipe
  const pressed = eOut(seg(t, T.swipeTouch + .05, T.swipeTouch + .2));
  const sp = eIO(seg(t, ...T.swipe));
  const kx = lerp(29, 337, sp);
  const knob = $('knob');
  knob.style.left = kx + 'px';
  knob.style.background = `rgba(255,255,255,${lerp(.16, 1, pressed)})`;
  const ac = Math.round(lerp(255, 6, pressed));
  $('knobArrow').setAttribute('stroke', `rgb(${ac},${ac},${ac})`);
  knob.style.boxShadow = `0 0 ${30 * pressed}px ${4 * pressed}px rgba(255,105,16,${.75 * pressed})`;
  const trail = $('trail');
  trail.style.width = (kx - 24 + 64) + 'px';
  trail.style.opacity = pressed;
  trail.style.background = 'linear-gradient(90deg, rgba(255,105,16,0) 0%, rgba(255,105,16,.10) 30%, rgba(255,105,16,.45) 78%, rgba(255,125,45,.9) 100%)';
  $('swipeText').style.color = `rgba(255,255,255,${lerp(.48, .9, eOut(seg(t, T.swipe[0], T.swipe[0] + .45)))})`;

  // after the swipe: blur + darken, then an orange light runs from the bottom edge out
  // past the top; its tail follows it out and leaves the confirm screen behind
  const [s0, s1e] = T.stream;
  const bl = eSm(seg(t, s0, s0 + .5));
  const s1 = $('s1');
  s1.style.display = t > s0 + 1.8 ? 'none' : 'block';
  s1.style.filter = blurF(64 * bl, `brightness(${lerp(1, .32, bl)})`);   // melted right down, no shapes left under the light
  // the light's front is the top of a tall ellipse, so it arcs: its crown leads and its
  // flanks trail down the sides. Its tail is the same arc, following it out.
  const EX = 700, EY = 1000;                                        // a gentle arc: ~50 pts of sag across the screen                                       // ellipse radii (screen pts)
  const f = lerp(1050, -300, eSm(seg(t, s0 + .15, s0 + 1.75)));       // the crown, y in screen pts
  const g = lerp(1250, -420, eSm(seg(t, s0 + 1.15, s1e)));          // the tail's crown
  const on = t > s0 + .15 && t < s1e;
  $('stream').style.display = on ? 'block' : 'none';
  if (on) {
    // the layer overhangs the screen by 40 pts so its blur has no edge to darken
    Object.assign($('stream').style, { left: '-40px', top: '-40px', width: '510px', height: '1012px', filter: 'blur(14px)' });
    const at = y => `${EX}px ${EY}px at 50% ${(y + EY + 40).toFixed(1)}px`;
    $('stream').style.mixBlendMode = 'screen';
    $('stream').style.background =
      `radial-gradient(${at(f)}, rgba(170,42,0,.30) 0%, rgba(210,58,0,.36) 72%, rgba(255,88,12,.5) 84%, rgba(255,120,40,.72) 91%, ` +
      `rgba(255,170,100,.88) 96.5%, rgba(255,150,70,.55) 101%, rgba(255,125,45,.26) 106%, rgba(255,120,40,.08) 111%, rgba(255,120,40,0) 116%)`;
    $('stream').style.webkitMaskImage = $('stream').style.maskImage = `radial-gradient(${at(g)}, transparent 93%, #000 100%)`;
  }

  // ===== 2 · confirm =====
  const s2 = $('s2');
  const r = eOut(seg(t, T.confirmIn, T.confirmIn + .5));
  s2.style.display = r <= 0 ? 'none' : 'block';
  s2.style.opacity = r;
  const b0 = T.confirmIn + .05;
  $('s2avatar').style.transform = `scale(${lerp(.6, 1, eBack(seg(t, b0, b0 + .5), 1.6))})`;
  $('s2title').style.transform = `translateY(${16 * (1 - eOut(seg(t, b0 + .06, b0 + .55)))}px)`;
  $('s2card').style.transform = `translateY(${28 * (1 - eOut(seg(t, b0 + .12, b0 + .65)))}px)`;
  const btnIn = eOut(seg(t, b0 + .18, b0 + .72));
  const press = pulse(t, T.confirmTap, .06, .28);
  $('s2btn').style.transform = `translateY(${36 * (1 - btnIn)}px) scale(${1 - .035 * press})`;
  $('s2btn').style.opacity = btnIn;

  // tap → the shockwave (applied at the end of render); what it has swallowed is dimmed
  // and softened — a real circle, since backdrop-filter ignores a circular clip-path —
  // then, once it has passed, the dim deepens behind the sheet
  const wv = wave(t), dim = $('dim');
  dim.style.display = wv.p > 0 ? 'block' : 'none';
  if (wv.p > 0) {
    const full = wv.p >= 1;
    Object.assign(dim.style, full
      ? { left: '0px', top: '0px', width: '430px', height: '932px', borderRadius: '0' }
      : { left: (215 - wv.R + 40) + 'px', top: (wv.cy - wv.R + 40) + 'px', width: 2 * (wv.R - 40) + 'px', height: 2 * (wv.R - 40) + 'px', borderRadius: '50%' });
    const a = .66, bl = 16;
    dim.style.background = `rgba(0,0,0,${a})`;
    dim.style.backdropFilter = dim.style.webkitBackdropFilter = `blur(${bl.toFixed(2)}px)`;
  }

  // the sheet shoots up, blurred by its own speed
  // the Sending sheet is already sitting inside the shockwave: the dome uncovers it as
  // it sweeps up (clipped just behind the glowing rim), and it settles as the warp fades
  const sheet = $('sheet');
  sheet.style.display = wv.p > 0 ? 'block' : 'none';
  sheet.style.clipPath = wv.p > 0 && wv.p < 1 ? `circle(${(wv.R - 24).toFixed(1)}px at ${215 - 10}px ${(wv.cy - 462).toFixed(1)}px)` : 'none';
  const settle = eOut(seg(t, T.wave[0] + .2, T.wave[1] + .25));
  sheet.style.transform = `translateY(${(26 * (1 - settle)).toFixed(2)}px) scale(${(.97 + .03 * settle).toFixed(4)})`;
  sheet.style.filter = blurF(6 * (1 - settle));
  sheet.style.boxShadow = '0 0 0 1px rgba(255,255,255,.08) inset';

  $('spin').style.transform = `rotate(${(t * 420) % 360}deg)`;

  // ===== burst =====
  const B0 = T.burst;
  // dust gathers round the icon
  const gd = bell(t, B0 - .3, B0 + .45);
  gdust.forEach(g => {
    const a = g.a + (t - B0) * g.spin, rr = g.r * lerp(.8, 1.6, seg(t, B0 - .3, B0 + .45));
    g.el.style.left = (ICON[0] + Math.cos(a) * rr) + 'px'; g.el.style.top = (ICON[1] + Math.sin(a) * rr * .9) + 'px';
    g.el.style.opacity = gd * (.5 + .5 * Math.sin(g.ph + t * g.sp));
  });
  // a thick green ring rushes out from the icon
  const b = seg(t, B0 + .05, B0 + .75);
  const RR = 14 + 620 * eOut(b);
  const ring = $('ring');
  ring.style.display = 'none';                                   // the success shockwave does this now
  const ra = 1 - seg(b, .45, 1);
  Object.assign(ring.style, { width: 2 * RR + 'px', height: 2 * RR + 'px', left: (ICON[0] - RR) + 'px', top: (ICON[1] - RR) + 'px',
    boxShadow: `inset 0 0 ${36 + 30 * b}px ${22 + 26 * b}px rgba(70,235,120,${.95 * ra}), 0 0 ${40 + 30 * b}px ${16 + 14 * b}px rgba(40,210,100,${.8 * ra})`,
    filter: 'blur(4px)' });
  const tint = Math.sin(Math.PI * seg(t, B0 + .05, B0 + 1.1));
  $('tint').style.background = `radial-gradient(70% 60% at 50% 12%, rgba(31,193,99,${.22 * tint}) 0%, rgba(31,193,99,${.10 * tint}) 50%, rgba(31,193,99,0) 100%)`;
  // the content blurs while the ring is over it
  const cb = bell(t, B0 + .05, B0 + .75);
  $('sheetBody').style.filter = blurF(3 * cb, cb > .01 ? `saturate(${1 + .5 * cb})` : '');
  // the edge lights up green, holds, then fades
  const glow = t < B0 + .3 ? 0 : Math.min(1, (t - B0 - .3) / .25) * (1 - .6 * seg(t, B0 + .7, B0 + 1.5)) * (1 - seg(t, B0 + 1.5, T.end - .25));
  $('edge').style.boxShadow = glow > .002
    ? `inset 0 0 0 ${2 * glow}px rgba(120,255,160,${.95 * glow}), inset 0 0 ${60 * glow}px ${10 * glow}px rgba(40,215,100,${.85 * glow}), inset 0 -30px 60px -20px rgba(60,230,110,${.6 * glow})`
    : 'none';
  // token → solid green dot → check drawn in
  const ti = seg(t, B0 + .1, B0 + .3);
  $('tok').style.opacity = 1 - ti; $('tok').style.transform = `scale(${1 - .25 * ti})`; $('tok').style.filter = blurF(6 * ti);
  const ci = seg(t, B0 + .15, B0 + .55);
  $('chk').style.opacity = ci > 0 ? 1 : 0;
  $('chk').style.transform = `scale(${lerp(.55, 1, eBack(ci, 1.8))})`;
  $('chk').style.filter = blurF(6 * (1 - eOut(seg(t, B0 + .15, B0 + .6))));
  $('chkPath').setAttribute('stroke-dashoffset', 1 - eOut(seg(t, B0 + .55, B0 + .9)));
  const lt = eOut(seg(t, B0 + .3, B0 + .55));
  $('stSending').style.opacity = 1 - lt; $('stSent').style.opacity = lt;
  $('stSent').style.transform = `translateY(${6 * (1 - lt)}px)`;
  const bt = eOut(seg(t, B0 + .45, B0 + .7));
  $('sbtn').style.background = `rgba(255,255,255,${lerp(.9, 1, bt)})`;
  $('procLbl').style.opacity = 1 - bt; $('doneLbl').style.opacity = bt;

  // touch dot
  let tp = null;
  for (const [at, k] of T.keys) if (t > at - .1 && t < at + .26) tp = { xy: keyCenter(k), at, o: Math.min(seg(t, at - .1, at - .03), 1 - seg(t, at + .12, at + .26)) };
  if (t > T.swipeTouch - .1 && t < T.swipeLift + .18) tp = { xy: [kx + 32, 837], at: T.swipeTouch + .05, o: Math.min(seg(t, T.swipeTouch - .1, T.swipeTouch), 1 - seg(t, T.swipeLift, T.swipeLift + .18)) };
  if (t > T.confirmTap - .35 && t < T.confirmTap + .3) tp = { xy: [232, 840], at: T.confirmTap, o: Math.min(seg(t, T.confirmTap - .35, T.confirmTap - .22), 1 - seg(t, T.confirmTap + .14, T.confirmTap + .3)) };
  const touch = $('touch');
  if (tp) {
    const hp = clamp((t - tp.at) / .06);
    touch.style.opacity = tp.o; touch.style.left = tp.xy[0] + 'px'; touch.style.top = tp.xy[1] + 'px';
    touch.style.transform = `scale(${lerp(1.12, .88, hp)})`;
  } else touch.style.opacity = 0;

  return applyRipple(t);
}
window.render = render;
window.DURATION = T.end;
window.SIZE = [W, H];

const qs = new URLSearchParams(location.search);
if (!qs.has('capture')) {
  document.fonts.ready.then(() => {
    init();
    if (qs.has('t')) { render(parseFloat(qs.get('t'))); return; }
    const t0 = performance.now();
    const loop = () => { render(((performance.now() - t0) / 1000) % T.end); requestAnimationFrame(loop); };
    loop();
  });
}
