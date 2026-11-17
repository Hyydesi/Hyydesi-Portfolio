// Records the exchange's mobile flow (localhost:5173 at 440×932) in a phone on a
// white 1080×1080 square, the same shell as scripts/payment-flow.
//
//   node scripts/exchange-flow/record-mobile.mjs                    # → ~/Downloads/exchange-mobile.mp4
//   node scripts/exchange-flow/record-mobile.mjs --stills 1.2,3.4    # PNG stills into out/
//   node scripts/exchange-flow/record-mobile.mjs --plate --fps 30 --scale 1 --out <master.mp4>
//                                    # the product-design plate, to cut into public/assets/works/product
//
// Like record.mjs, the live UI runs in a same-origin iframe stepped frame by frame
// (Playwright clock, paused CSS animations, the Binance stream replayed on video time).
// Flow: tap Trade → the trade screen pushes in from the right → zoom in, drag the size
// slider → Cross → Isolated → Confirm → 20x → drag to 30x → Confirm.
// Both slider thumbs are drawn as iOS 26 liquid glass: pressed, the white capsule swells
// into a clear lens that magnifies the track, stretches with the drag's speed and
// springs back to a capsule on release.

import { createRequire } from 'module';
import { spawn } from 'child_process';
import { mkdirSync } from 'fs';
import { homedir } from 'os';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const { chromium } = require(join(homedir(), '.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
const FFMPEG = join(homedir(), 'Library/Application Scripts/com.lowtechguys.Clop/bin/arm64/ffmpeg');
const HERE = dirname(fileURLToPath(import.meta.url));

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') ? [...a, [v.slice(2), all[i + 1]]] : a), []));
const FPS = +(args.fps || 60);
const DPR = +(args.scale || 2);
const OUT = args.out || join(homedir(), 'Downloads', 'exchange-mobile.mp4');
const STILLS = args.stills ? args.stills.split(',').map(Number) : null;
const ORIGIN = 'http://localhost:5173';

// ---------- geometry ----------
// --plate: the /work/product-design plate instead (573.18 × 374 on #f8f8f8, the
// phone 322.82 tall with its top 28.88 down, centred, as scripts/product-clip.py
// stands every phone), for cutting into the site's files.
const PLATE = 'plate' in args;
const SW = 440, SH = 932;                 // the screen, in CSS px
const RIM = 5, BEZ = 12, SCR_R = 62;
const PW = SW + 2 * (RIM + BEZ), PH = SH + 2 * (RIM + BEZ);
const PU = PH / 322.82;                   // CSS px per plate unit
const W = PLATE ? 2 * Math.round((573.18 * PU) / 2) : 1080, H = PLATE ? 2 * Math.round((374 * PU) / 2) : 1080;
const GROUND = PLATE ? '#f8f8f8' : '#fff';
const PX = (W - PW) / 2, PY = PLATE ? 28.88 * PU : (H - PH) / 2;
const SX = PX + RIM + BEZ, SY = PY + RIM + BEZ; // screen origin on the canvas
const STATUS = 54, HOME = 22;             // status bar, home-indicator room

// ---------- easing / springs ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, p) => a + (b - a) * p;
const eIO = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const ePush = (p) => 1 - Math.pow(1 - p, 4);   // UIKit push: fast out, long settle
class Spring {
  constructor(k, c, x = 0) { this.k = k; this.c = c; this.x = x; this.v = 0; }
  step(target, dt) {
    for (let i = 0; i < 4; i++) { const h = dt / 4; this.v += (this.k * (target - this.x) - this.c * this.v) * h; this.x += this.v * h; }
    return this.x;
  }
}

// ---------- timeline (seconds) ----------
const at = (sel, fx = 0.5, fy = 0.5) => ({ sel, fx, fy });
const TAPS = [
  { t: 0.95, to: at('#mTradeBtn'), push: true },
  { t: 6.15, to: at('#marginMode', 0.4) },
  { t: 6.95, to: at('.mm-opt[data-mode="isolated"]') },
  { t: 7.7, to: at('#mmConfirm') },
  { t: 8.55, to: at('#levBtn', 0.4) },
  { t: 11.55, to: at('#lvConfirm') },
];
const PUSH = 0.55;                        // push duration
// Slider drags: press at t0, finger path [[t, fraction]...], lift at t1.
const DRAGS = [
  { key: 'pct', sel: '#pctRange', rest: [34, 20], act: [58, 36], shadow: 0, t0: 2.75, t1: 4.55,
    path: [[2.95, 0], [3.85, 0.64], [4.35, 0.5]] },
  { key: 'lv', sel: '#lvRange', rest: [38, 26], act: [62, 42], shadow: 0.4, t0: 9.3, t1: 11.0,
    path: [[9.45, 19 / 39], [10.4, 33.6 / 39], [10.85, 29 / 39]] },
];
const ZOOM = { in: [1.85, 2.6], out: [4.85, 5.6], z: 1.55, sel: '.slider' };
const DURATION = 13.2;

// ---------- wrapper page ----------
const STATUS_SVG = `<svg style="position:absolute;left:347px;top:21px" width="67" height="12" viewBox="0 0 67 12" fill="none"><path d="M1 7.5H2C2.55 7.5 3 7.95 3 8.5V10.5C3 11.05 2.55 11.5 2 11.5H1C.45 11.5 0 11.05 0 10.5V8.5C0 7.95.45 7.5 1 7.5Z" fill="white"/><path d="M5.5 5.5H6.5C7.05 5.5 7.5 5.950 7.5 6.5V10.5C7.5 11.05 7.05 11.5 6.5 11.5H5.5C4.95 11.5 4.5 11.05 4.5 10.5V6.5C4.5 5.95 4.95 5.5 5.5 5.5Z" fill="white"/><path d="M10 3.5H11C11.55 3.5 12 3.93 12 4.46V10.54C12 11.07 11.55 11.5 11 11.5H10C9.45 11.5 9 11.07 9 10.54V4.46C9 3.93 9.45 3.5 10 3.5Z" fill="white"/><path d="M14.5.5H15.5C16.05.5 16.5.96 16.5 1.53V10.47C16.5 11.04 16.05 11.5 15.5 11.5H14.5C13.95 11.5 13.5 11.04 13.5 10.47V1.53C13.5.96 13.95.5 14.5.5Z" fill="white" fill-opacity="0.2"/><path d="M26.83 8.93C28.08 7.84 29.92 7.84 31.170 8.93C31.23 8.98 31.27 9.07 31.27 9.15C31.27 9.24 31.24 9.32 31.18 9.38L29.22 11.41C29.16 11.47 29.08 11.5 29 11.5C28.92 11.5 28.84 11.47 28.78 11.41L26.82 9.38C26.76 9.32 26.73 9.24 26.73 9.15C26.73 9.07 26.77 8.98 26.83 8.93ZM24.21 6.23C26.91 3.67 31.09 3.67 33.79 6.23C33.85 6.29 33.89 6.37 33.89 6.46C33.89 6.54 33.85 6.63 33.79 6.69L32.66 7.86C32.54 7.98 32.36 7.98 32.24 7.87C31.35 7.05 30.2 6.59 29 6.59C27.81 6.59 26.65 7.05 25.77 7.87C25.65 7.98 25.46 7.98 25.34 7.86L24.21 6.69C24.15 6.63 24.12 6.55 24.12 6.46C24.12 6.37 24.15 6.29 24.21 6.23ZM21.59 3.54C25.73-.51 32.27-.51 36.41 3.54C36.47 3.6 36.5 3.68 36.5 3.77C36.5 3.85 36.47 3.94 36.41 4L35.27 5.17C35.16 5.29 34.97 5.29 34.85 5.170C33.27 3.64 31.18 2.78 29 2.78C26.82 2.78 24.73 3.64 23.15 5.17C23.03 5.29 22.84 5.29 22.73 5.17L21.59 4C21.53 3.94 21.5 3.85 21.5 3.77C21.5 3.68 21.53 3.6 21.59 3.54Z" fill="white"/><rect x="42" y="0.5" width="21.61" height="11" rx="2.17" stroke="white" stroke-opacity="0.6"/><path d="M65.13 3.88V8.12C65.960 7.76 66.5 6.92 66.5 6C66.5 5.08 65.96 4.24 65.13 3.88Z" fill="white" fill-opacity="0.6"/><rect x="43.55" y="2.12" width="18.5" height="7.76" rx="1.33" fill="white"/></svg>`;
const BUTTONS = [['L', 169, 43], ['L', 243, 71], ['L', 326, 71], ['R', 269, 105]]
  .map(([s, y, h]) => `<div class="btn-side" style="${s === 'L' ? 'left' : 'right'}:-2.5px;top:${y}px;height:${h}px"></div>`).join('');
const WRAP = `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:${GROUND}}
#cam{position:absolute;left:0;top:0;width:${W}px;height:${H}px;transform-origin:0 0}
#phone{position:absolute;left:${PX}px;top:${PY}px;width:${PW}px;height:${PH}px;padding:${RIM}px;border-radius:${SCR_R + BEZ + RIM}px;
  background:linear-gradient(145deg,#f4f4f6 0%,#c9c9ce 22%,#ececef 48%,#b8b8be 76%,#e4e4e8 100%);box-shadow:inset 0 0 0 1px rgba(0,0,0,.10)}
#bezel{position:relative;width:100%;height:100%;padding:${BEZ}px;border-radius:${SCR_R + BEZ}px;background:#000;box-shadow:inset 0 0 0 1.5px #2a2a2c}
#clip{position:relative;width:100%;height:100%;overflow:hidden;border-radius:${SCR_R}px;background:#0a0b0a;isolation:isolate}
.btn-side{position:absolute;width:5px;border-radius:3px;background:linear-gradient(90deg,#a9a9ae,#e2e2e6 60%,#bdbdc2)}
#ui{position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;border:0}
#old{position:absolute;left:0;top:0;width:${SW}px;height:${SH}px;display:none}
#shade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none}
#chrome{position:absolute;inset:0;pointer-events:none;z-index:5}
#time{position:absolute;left:44px;top:17px;width:60px;font:600 16px/20px -apple-system,"SF Pro Text","Inter",system-ui,sans-serif;color:#fff;letter-spacing:-.2px}
#island{position:absolute;left:${(SW - 126) / 2}px;top:11px;width:126px;height:37px;border-radius:19px;background:#000}
#homeBar{position:absolute;left:${(SW - 140) / 2}px;bottom:8px;width:140px;height:5px;border-radius:3px;background:#fff}
#touch{position:absolute;left:0;top:0;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;pointer-events:none;z-index:6;
  background:rgba(255,255,255,.30);box-shadow:inset 0 0 0 2px rgba(255,255,255,.55),0 4px 14px rgba(0,0,0,.35);opacity:0}
</style></head><body><div id="cam"><div id="phone">${BUTTONS}<div id="bezel"><div id="clip">
<img id="old"><div id="shade"></div><iframe id="ui" src="/#connect"></iframe>
<div id="chrome"><div id="time">9:41</div>${STATUS_SVG}<div id="island"></div><div id="homeBar"></div></div>
<div id="touch"></div></div></div></div></div></body></html>`;

// Injected into the UI frame.
const UI_CSS = `
  html{scrollbar-width:none} ::-webkit-scrollbar{display:none}
  body{padding-top:${STATUS}px!important}
  .m-thead{padding-top:10px!important}
  .m-tabbar{padding-bottom:${10 + HOME}px!important}
  .m-sheet{padding-bottom:${22 + HOME}px!important}
  .modal{padding-bottom:${24 + HOME}px!important}
  .toasts{bottom:${130 + HOME}px!important}
  #pctRange::-webkit-slider-thumb,#lvRange::-webkit-slider-thumb{opacity:0}
  .lq{position:absolute;z-index:6;overflow:hidden;pointer-events:none;will-change:transform}
  .lq>div{position:absolute;inset:0;border-radius:inherit}
  .lq>.lq-mag{inset:auto;transform-origin:0 0;pointer-events:none}
  .lq-tint{background:radial-gradient(120% 90% at 50% 0%,rgba(255,255,255,.22),rgba(255,255,255,.03) 55%,rgba(255,255,255,.07) 100%)}
  .lq-solid{background:#fff}
  .lq-rim{box-shadow:inset 0 0 0 1px rgba(255,255,255,.55),inset 0 1.5px 1.5px rgba(255,255,255,.9),inset 0 -1.5px 2px rgba(255,255,255,.28),
    inset 4px 0 6px -2px rgba(140,205,255,.30),inset -4px 0 6px -2px rgba(255,165,215,.26)}
`;

// In the UI frame: step CSS animations by hand, and draw a liquid thumb.
const UI_FNS = () => {
  const seen = new WeakSet();
  window.__step = (dt) => {
    for (const a of document.getAnimations()) {
      if (!seen.has(a)) { seen.add(a); a.pause(); if (a.currentTime == null) a.currentTime = 0; continue; }
      const end = a.effect && a.effect.getComputedTiming().endTime;
      const next = (a.currentTime || 0) + dt;
      if (Number.isFinite(end) && next >= end) a.finish(); else a.currentTime = next;
    }
  };
  const groundOf = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = getComputedStyle(e).backgroundColor;
      if (c && c !== 'transparent' && !/rgba\(.*, 0\)$/.test(c)) return c;
    }
    return '#0a0b0a';
  };
  // s: { f: thumb fraction, p: swell (spring, may overshoot), g: glass 0..1, sx, sy, rest:[w,h], act:[w,h], shadow }
  window.__lens = (key, sel, s) => {
    const inp = document.querySelector(sel);
    const par = inp && inp.parentElement;
    if (!par || !inp.offsetParent) return;
    let el = document.getElementById('lq-' + key);
    if (!el) {
      el = document.createElement('div');
      el.id = 'lq-' + key; el.className = 'lq';
      el.innerHTML = '<div class="lq-mag"></div><div class="lq-tint"></div><div class="lq-solid"></div><div class="lq-rim"></div>';
      par.appendChild(el);
    }
    const ir = inp.getBoundingClientRect(), pr = par.getBoundingClientRect();
    const [rw, rh] = s.rest, [aw, ah] = s.act;
    const cx = ir.left - pr.left + rw / 2 + s.f * (ir.width - rw);
    const cy = ir.top - pr.top + ir.height / 2;
    const w = rw + (aw - rw) * s.p, h = rh + (ah - rh) * s.p, g = s.g;
    Object.assign(el.style, {
      left: cx - w / 2 + 'px', top: cy - h / 2 + 'px', width: w + 'px', height: h + 'px', borderRadius: h / 2 + 'px',
      transform: `scale(${s.sx},${s.sy})`, background: groundOf(par),
      boxShadow: `0 ${2 + 5 * g}px ${6 + 14 * g}px rgba(0,0,0,${s.shadow * (1 - g) + 0.45 * g})`,
    });
    // the lens: the slider's own track and stops, cloned and magnified about the lens centre
    const mag = el.firstChild;
    mag.className = 'lq-mag ' + par.className;
    mag.innerHTML = '';
    for (const c of [...par.children]) if (c !== el) mag.appendChild(c.cloneNode(true));
    // The native fill runs to f of the whole track, which the opaque thumb hides; seen
    // through the glass it must end under the thumb's centre.
    const track = mag.querySelector('input[type="range"]');
    if (track) track.style.setProperty('--fill', ((rw / 2 + s.f * (ir.width - rw)) / ir.width) * 100 + '%');
    const m = 1 + 0.32 * g;
    Object.assign(mag.style, {
      position: 'absolute', left: '0px', top: '0px', margin: '0', width: pr.width + 'px', height: pr.height + 'px',
      transform: `translate(${w / 2}px,${h / 2}px) scale(${m}) translate(${-cx}px,${-cy}px)`,
      opacity: String(g), filter: 'saturate(1.25) brightness(1.08)',
    });
    el.children[1].style.opacity = String(g);
    el.children[2].style.opacity = String(1 - g);
    el.children[3].style.opacity = String(g);
  };
  window.__setRange = (sel, v) => {
    const inp = document.querySelector(sel);
    if (+inp.value === v) return;
    inp.value = v;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  };
};

// ---------- main ----------
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
const ws = { live: true, buf: [], client: null, t0: 0 };
await context.routeWebSocket(/binance/, (route) => {
  const server = route.connectToServer();
  ws.client = route;
  server.onMessage((m) => { if (ws.live) route.send(m); else ws.buf.push({ t: Date.now(), m }); });
  route.onMessage((m) => server.send(m));
});
await context.route(`${ORIGIN}/__flow`, (r) => r.fulfill({ contentType: 'text/html', body: WRAP }));
await context.clock.install();

const page = await context.newPage();
await page.goto(`${ORIGIN}/__flow`);
const ui = await (await page.waitForSelector('#ui')).contentFrame();
await ui.waitForLoadState('load');
await ui.addStyleTag({ content: UI_CSS });
await ui.waitForFunction(() => document.getElementById('feedLabel')?.innerText.includes('Live'), null, { timeout: 20000 });
await ui.evaluate(() => { document.querySelector('.m-tabbar [data-view="chart"]')?.click(); window.scrollTo(0, 0); });
await page.waitForTimeout(4200);        // the wallet's toast clears
// The demo account trades against the live price, so a run can open with its sample
// orders filled or its BTC long stopped out, and nothing left to size with. Refuse that.
const account = await ui.evaluate(() => ({
  avail: parseFloat(document.getElementById('availLabel').textContent.replace(/,/g, '')) || 0,
  btc: !!document.querySelector('#bottomBody, .bottom-card')?.textContent.includes('BTC-PERP'),
}));
console.log('available', account.avail, '| BTC long', account.btc);
if (account.avail < 1000) { console.error('demo account has no free margin; run again'); process.exit(2); }
await ui.evaluate(UI_FNS);

const rectOf = (sel) => ui.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);

// camera: zoom about the size slider, which drifts toward the middle
let focus = null;
function camera(t) {
  const p = eIO(seg(t, ...ZOOM.in)) * (1 - eIO(seg(t, ...ZOOM.out)));
  if (!focus || p === 0) return { z: 1, tx: 0, ty: 0, p };
  const z = lerp(1, ZOOM.z, p);
  const fx = SX + focus.x, fy = SY + focus.y;
  const gx = lerp(fx, W / 2, p), gy = lerp(fy, H * 0.47, p);
  return { z, tx: gx - fx * z, ty: gy - fy * z, p };
}
const toCanvas = (cam, x, y) => ({ x: cam.tx + (SX + x) * cam.z, y: cam.ty + (SY + y) * cam.z });

await context.clock.pauseAt(Date.now() + 300);
ws.live = false; ws.t0 = Date.now(); ws.buf = [];

let ff = null;
if (!STILLS) {
  mkdirSync(dirname(OUT), { recursive: true });
  ff = spawn(FFMPEG, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
} else mkdirSync(join(HERE, 'out'), { recursive: true });

const frames = Math.round(DURATION * FPS);
const dt = 1 / FPS;
let clockMs = 0, pushAt = null;
const done = new Set();
const once = (key, t, a) => (t >= a && !done.has(key) ? (done.add(key), true) : false);
const tapPts = {};
const lens = Object.fromEntries(DRAGS.map((d) => [d.key, {
  swell: new Spring(320, 17), glass: new Spring(260, 26), vel: new Spring(380, 30), pos: new Spring(420, 34),
  f: null, prevF: null, range: null,
}]));

for (let i = 0; i < frames; i++) {
  const t = i * dt;
  if (!focus && t >= ZOOM.in[0] - 0.2) { const r = await rectOf(ZOOM.sel); focus = { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
  const cam = camera(t);

  // ---- taps ----
  let touch = null;
  for (const tap of TAPS) {
    const down = tap.t - 0.09;
    if (t >= down - 0.06 && t < tap.t + 0.3) {
      if (!tapPts[tap.t]) { const r = await rectOf(tap.to.sel); tapPts[tap.t] = { x: r.x + r.w * tap.to.fx, y: r.y + r.h * tap.to.fy }; }
      const pt = tapPts[tap.t];
      const a = seg(t, down - 0.06, down), b = seg(t, tap.t, tap.t + 0.3);
      touch = { x: pt.x, y: pt.y, o: a * (1 - b), s: lerp(0.7, 1, a) + 0.15 * b };
      const c = toCanvas(cam, pt.x, pt.y);
      if (once('d' + tap.t, t, down)) { await page.mouse.move(c.x, c.y); await page.mouse.down(); }
      if (once('u' + tap.t, t, tap.t)) {
        if (tap.push) {
          // a still of the screen we are leaving, to push off to the left
          await page.evaluate(() => { document.getElementById('chrome').style.visibility = 'hidden'; document.getElementById('touch').style.opacity = '0'; });
          const shot = await page.screenshot({ type: 'png', clip: { x: SX, y: SY, width: SW, height: SH } });
          await page.evaluate((src) => { const o = document.getElementById('old'); o.src = src; o.style.display = 'block'; document.getElementById('chrome').style.visibility = ''; }, 'data:image/png;base64,' + shot.toString('base64'));
          await page.evaluate(() => document.getElementById('old').decode());
          pushAt = t;
        }
        await page.mouse.up();
        await page.mouse.move(2, 2);
      }
    }
  }

  // ---- drags (liquid thumbs) ----
  const lensStates = [];
  for (const d of DRAGS) {
    const L = lens[d.key];
    if (L.range == null && t >= d.t0 - 0.5) {
      L.range = await ui.evaluate((s) => { const e = document.querySelector(s); return { min: +e.min, max: +e.max, v: +e.value }; }, d.sel);
    }
    if (L.range == null) { lensStates.push([d, { f: 0, p: 0, g: 0, sx: 1, sy: 1 }]); continue; }
    const { min, max } = L.range;
    const pressed = t >= d.t0 && t < d.t1;
    // finger fraction along the track
    let finger = (L.range.v - min) / (max - min);
    if (t >= d.t0) {
      const pts = d.path;
      finger = pts[0][1];
      for (let k = 1; k < pts.length; k++) if (t >= pts[k - 1][0]) finger = lerp(pts[k - 1][1], pts[k][1], eIO(seg(t, pts[k - 1][0], pts[k][0])));
    }
    if (pressed) {
      const v = Math.round(min + finger * (max - min));
      await ui.evaluate(([s, v]) => window.__setRange(s, v), [d.sel, v]);
      L.last = v;
    }
    // while held the lens rides the finger; let go, it settles on the value's stop
    const target = pressed || L.last == null ? finger : (L.last - min) / (max - min);
    if (L.f == null) { L.pos.x = target; L.f = target; }
    L.f = pressed ? target : L.pos.step(target, dt);
    if (pressed) { L.pos.x = L.f; L.pos.v = 0; }
    const raw = L.prevF == null ? 0 : (L.f - L.prevF) / dt;
    L.prevF = L.f;
    const vel = L.vel.step(raw, dt);
    const p = L.swell.step(pressed ? 1 : 0, dt);
    const g = clamp(L.glass.step(pressed ? 1 : 0, dt));
    const st = clamp(Math.abs(vel) * 0.55, 0, 0.32) * clamp(p, 0, 1);
    lensStates.push([d, { f: L.f, p: Math.max(0, p), g, sx: 1 + st, sy: 1 - st * 0.5 }]);
  }

  // ---- push transition ----
  const push = pushAt == null ? null : ePush(seg(t, pushAt, pushAt + PUSH));

  await page.evaluate(({ cam, touch, push, SW }) => {
    document.getElementById('cam').style.transform = `translate(${cam.tx}px,${cam.ty}px) scale(${cam.z})`;
    const tEl = document.getElementById('touch');
    if (touch) { tEl.style.opacity = String(touch.o); tEl.style.transform = `translate(${touch.x}px,${touch.y}px) scale(${touch.s})`; }
    else tEl.style.opacity = '0';
    const ui = document.getElementById('ui'), old = document.getElementById('old'), shade = document.getElementById('shade');
    if (push != null && push < 1) {
      ui.style.transform = `translateX(${(1 - push) * SW}px)`;
      ui.style.boxShadow = `0 0 30px rgba(0,0,0,${0.5 * (1 - push)})`;
      old.style.transform = `translateX(${-0.3 * SW * push}px)`;
      shade.style.opacity = String(0.35 * push);
    } else if (push != null) {
      ui.style.transform = ''; ui.style.boxShadow = ''; old.style.display = 'none'; shade.style.opacity = '0';
    }
  }, { cam, touch, push, SW });
  await ui.evaluate((ls) => { for (const [d, s] of ls) window.__lens(d.key, d.sel, { ...s, rest: d.rest, act: d.act, shadow: d.shadow }); }, lensStates);

  // ---- advance time ----
  const next = Math.round(((i + 1) * 1000) / FPS);
  await context.clock.runFor(next - clockMs);
  clockMs = next;
  await ui.evaluate((ms) => window.__step(ms), 1000 / FPS);
  while (ws.buf.length && ws.buf[0].t - ws.t0 <= t * 1000) ws.client.send(ws.buf.shift().m);

  if (STILLS) {
    const s = STILLS.find((x) => Math.abs(x - t) < 0.5 / FPS);
    if (s != null) { const f = join(HERE, 'out', `m${s.toFixed(2)}.png`); await page.screenshot({ path: f }); console.log(f); }
    if (t > Math.max(...STILLS)) break;
  } else {
    const png = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 60 === 0) console.log(`  ${i}/${frames}`);
  }
}

console.log('size %', await ui.evaluate(() => document.getElementById('pctRange').value),
  '| leverage', await ui.evaluate(() => document.getElementById('levLabel').textContent),
  '| margin', await ui.evaluate(() => document.getElementById('marginLabel').textContent));
if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(OUT); }
await browser.close();
