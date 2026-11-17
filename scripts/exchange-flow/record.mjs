// Records the exchange order flow (localhost:5173) as a 60 fps clip on the white
// 1146×748 frame of Figma node 667:59765 (UI at 38,80, 1072×584, rounded).
//
//   node scripts/exchange-flow/record.mjs                  # → ~/Downloads/exchange-buy-long.mp4
//   node scripts/exchange-flow/record.mjs --stills 2.6,5.4  # PNG stills into out/ next to this file
//
// The live UI runs in a same-origin iframe. Its JS clock is faked (Playwright clock),
// its CSS animations are paused and stepped by hand, and the Binance WebSocket is
// buffered and replayed on video time, so every frame is exact however slow capture is.
// Flow: type a size (slight zoom in) → Cross → Isolated → Confirm → leverage drag to 30x
// → Confirm → Buy / Long.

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
const OUT = args.out || join(homedir(), 'Downloads', 'exchange-buy-long.mp4');
const STILLS = args.stills ? args.stills.split(',').map(Number) : null;

// ---------- frame geometry (Figma 667:59765) ----------
const FW = 1146, FH = 748;
const BOX = { x: 38, y: 80, w: 1072, h: 584, r: 16 };
const UW = 1680, UH = 915;              // UI viewport: same aspect as the Figma image
const K0 = BOX.w / UW;
const ORIGIN = 'http://localhost:5173';

// ---------- easing ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, p) => a + (b - a) * p;
const eIO = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
const eIO5 = (p) => (p < 0.5 ? 16 * p ** 5 : 1 - Math.pow(-2 * p + 2, 5) / 2);

// ---------- timeline (seconds) ----------
// Targets are resolved lazily, when the move starts, from the live DOM (UI px).
const at = (sel, fx = 0.5, fy = 0.5) => ({ sel, fx, fy });
const thumb = (v) => ({ thumb: v });
const MOVES = [
  { t: [0.45, 1.25], to: at('#sizeInput', 0.62, 0.5) },
  { t: [3.75, 4.5], to: at('#marginMode', 0.5, 0.55) },
  { t: [5.05, 5.6], to: at('.mm-opt[data-mode="isolated"]', 0.45, 0.55) },
  { t: [6.0, 6.55], to: at('#mmConfirm', 0.5, 0.55) },
  { t: [7.0, 7.7], to: at('#levBtn', 0.5, 0.55) },
  { t: [8.2, 8.8], to: thumb(20) },
  { t: [9.0, 10.05], to: thumb(30), ease: eIO5 },
  { t: [10.4, 10.95], to: at('#lvConfirm', 0.5, 0.55) },
  { t: [11.35, 12.05], to: at('#submitBtn', 0.5, 0.55) },
];
const CLICKS = [1.35, 4.6, 5.7, 6.65, 7.8, 11.05, 12.15];
const DOWN = 8.9, UP = 10.15;            // leverage drag
const KEYS = [[2.15, '2'], [2.34, '5'], [2.52, '0'], [2.7, '0']];
const ZOOM = { in: [1.25, 2.05], out: [3.3, 4.1], z: 1.45 };
const DURATION = 14.4;
const START = { x: 1190, y: 640 };       // cursor rest point before the first move

// ---------- wrapper page ----------
const CURSOR_SVG = `<svg id="cur" width="26" height="26" viewBox="0 0 26 26"><path d="M5 2.5v18.2l4.6-4.4 3 6.9 3-1.3-3-6.8h6.3z" fill="#111" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
const WRAP = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${FW}px;height:${FH}px;overflow:hidden;background:#fff}
#box{position:absolute;left:${BOX.x}px;top:${BOX.y}px;width:${BOX.w}px;height:${BOX.h}px;border-radius:${BOX.r}px;overflow:hidden;background:#0a0b0b;isolation:isolate}
#ui{position:absolute;left:0;top:0;width:${UW}px;height:${UH}px;border:0;transform-origin:0 0;transform:scale(${K0})}
#cur{position:absolute;left:0;top:0;pointer-events:none;transform-origin:5px 2.5px;filter:drop-shadow(0 1.5px 2px rgba(0,0,0,.35));z-index:3}
.ring{position:absolute;left:0;top:0;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;pointer-events:none;z-index:2;
  background:rgba(150,150,150,.28);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.55);opacity:0}
</style></head><body><div id="box"><iframe id="ui" src="/"></iframe></div>${CURSOR_SVG}
<div class="ring" id="r0"></div><div class="ring" id="r1"></div></body></html>`;

// Injected into the UI frame: pause every CSS animation/transition and step them by hand.
const STEP_FN = () => {
  const seen = new WeakSet();
  window.__step = (dt) => {
    for (const a of document.getAnimations()) {
      if (!seen.has(a)) { seen.add(a); a.pause(); if (a.currentTime == null) a.currentTime = 0; continue; }
      const end = a.effect && a.effect.getComputedTiming().endTime;
      const next = (a.currentTime || 0) + dt;
      if (Number.isFinite(end) && next >= end) a.finish();
      else a.currentTime = next;
    }
  };
};

// ---------- camera ----------
function camera(t, anchor) {
  const p = eIO(seg(t, ...ZOOM.in)) * (1 - eIO(seg(t, ...ZOOM.out)));
  const z = lerp(1, ZOOM.z, p);
  const k = K0 * z;
  // The anchor (size field) drifts a little toward the middle as the camera pushes in,
  // while staying where it keeps the UI edge-to-edge in the box.
  const ax0 = anchor.x * K0, ay0 = anchor.y * K0;
  const ax = lerp(ax0, ax0 - 40, p), ay = lerp(ay0, ay0 + 50, p);
  const tx = clamp(ax - anchor.x * k, BOX.w - UW * k, 0);
  const ty = clamp(ay - anchor.y * k, BOX.h - UH * k, 0);
  return { k, tx, ty };
}
const toWrap = (cam, p) => ({ x: BOX.x + cam.tx + p.x * cam.k, y: BOX.y + cam.ty + p.y * cam.k });

// ---------- main ----------
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: FW, height: FH }, deviceScaleFactor: DPR });

// Binance stream: pass through live during the pre-roll, then replay on video time.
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
await ui.waitForFunction(() => document.querySelector('.status')?.innerText.includes('Live'), null, { timeout: 20000 });
// connect the demo wallet off-camera and let its toast clear
await ui.evaluate(() => document.getElementById('walletBtn').click());
await page.waitForTimeout(4200);
await ui.evaluate(() => document.activeElement?.blur());
await ui.evaluate(STEP_FN);
await ui.addStyleTag({ content: '*{scroll-behavior:auto!important}' });

const rectOf = (sel) => ui.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
async function resolve(to) {
  if (to.thumb != null) {
    const [r, info] = await Promise.all([rectOf('#lvRange'), ui.evaluate(() => { const e = document.getElementById('lvRange'); return { min: +e.min, max: +e.max }; })]);
    const f = (to.thumb - info.min) / (info.max - info.min);
    return { x: r.x + 8 + f * (r.w - 16), y: r.y + r.h / 2 };
  }
  const r = await rectOf(to.sel);
  return { x: r.x + r.w * to.fx, y: r.y + r.h * to.fy };
}
const field = await rectOf('.field-size');
const anchor = { x: field.x + field.w * 0.55, y: field.y + field.h / 2 };

// freeze time and start stepping
await context.clock.pauseAt(Date.now() + 300);
ws.live = false; ws.t0 = Date.now(); ws.buf = [];

let ff = null;
if (!STILLS) {
  mkdirSync(dirname(OUT), { recursive: true });
  const fw = FW * 2, fh = FH * 2;
  ff = spawn(FFMPEG, ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'png', '-i', '-',
    '-vf', `scale=${fw}:${fh}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '14',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
} else mkdirSync(join(HERE, 'out'), { recursive: true });

const frames = Math.round(DURATION * FPS);
let cur = { ...START }, from = { ...START }, active = -1, target = null;
let down = false, clockMs = 0;
const done = new Set();
const once = (key, t, at) => (t >= at && !done.has(key) ? (done.add(key), true) : false);

for (let i = 0; i < frames; i++) {
  const t = i / FPS;

  // cursor position in UI px
  const mi = MOVES.findIndex((m) => t >= m.t[0] && t <= m.t[1]);
  if (mi !== -1 && mi !== active) { active = mi; from = { ...cur }; target = await resolve(MOVES[mi].to); }
  if (mi === -1 && active !== -1 && t > MOVES[active].t[1]) { cur = { ...target }; }
  if (mi !== -1) {
    const m = MOVES[mi], p = (m.ease || eIO)(seg(t, ...m.t));
    const arc = Math.sin(Math.PI * p) * Math.min(28, Math.hypot(target.x - from.x, target.y - from.y) * 0.08);
    const dx = target.x - from.x, dy = target.y - from.y, len = Math.hypot(dx, dy) || 1;
    cur = { x: lerp(from.x, target.x, p) + (dy / len) * arc * (m.ease ? 0 : 1), y: lerp(from.y, target.y, p) - (dx / len) * arc * (m.ease ? 0 : 1) };
  }

  const cam = camera(t, anchor);
  const w = toWrap(cam, cur);

  // press state for the cursor sprite and click rings
  const presses = [...CLICKS.map((c) => [c, c + 0.09]), [DOWN, UP]];
  const pressed = presses.some(([a, b]) => t >= a && t < b);
  const last = presses.filter(([a]) => t >= a).map(([a]) => a).pop();
  await page.evaluate(({ cam, w, pressed, ringT, K0 }) => {
    document.getElementById('ui').style.transform = `translate(${cam.tx}px,${cam.ty}px) scale(${cam.k})`;
    const c = document.getElementById('cur');
    c.style.transform = `translate(${w.x - 5}px,${w.y - 2.5}px) scale(${pressed ? 0.86 : 1})`;
    const r = document.getElementById('r0');
    if (ringT != null && ringT < 0.55) {
      const p = ringT / 0.55, e = 1 - Math.pow(1 - p, 3);
      r.style.transform = `translate(${w.x}px,${w.y}px) scale(${0.25 + e * 0.85})`;
      r.style.opacity = String((1 - p) * (pressed ? 1 : 0.9));
    } else r.style.opacity = '0';
  }, { cam, w, pressed, ringT: last != null ? t - last : null, K0 });

  // real input, in wrapper coordinates (hit-testing goes through the iframe transform)
  await page.mouse.move(w.x, w.y);
  for (const c of CLICKS) {
    if (once('d' + c, t, c)) await page.mouse.down();
    if (once('u' + c, t, c + 0.09)) await page.mouse.up();
  }
  if (once('dragdown', t, DOWN)) await page.mouse.down();
  if (once('dragup', t, UP)) await page.mouse.up();
  for (const [kt, key] of KEYS) if (once('k' + kt, t, kt)) await page.keyboard.press(key);

  // advance JS time, CSS animations and the market stream by one frame
  const next = Math.round(((i + 1) * 1000) / FPS);
  await context.clock.runFor(next - clockMs);
  clockMs = next;
  await ui.evaluate((dt) => window.__step(dt), 1000 / FPS);
  while (ws.buf.length && ws.buf[0].t - ws.t0 <= t * 1000) ws.client.send(ws.buf.shift().m);

  if (STILLS) {
    const s = STILLS.find((x) => Math.abs(x - t) < 0.5 / FPS);
    if (s != null) { const f = join(HERE, 'out', `t${s.toFixed(2)}.png`); await page.screenshot({ path: f }); console.log(f); }
    if (t > Math.max(...STILLS)) break;
  } else {
    const png = await page.screenshot({ type: 'png' });
    if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 60 === 0) console.log(`  ${i}/${frames}`);
  }
}

console.log('leverage', await ui.evaluate(() => document.getElementById('levLabel').textContent),
  '| margin', await ui.evaluate(() => document.getElementById('marginLabel').textContent),
  '| size', await ui.evaluate(() => document.getElementById('sizeInput').value));
if (ff) { ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(OUT); }
await browser.close();
