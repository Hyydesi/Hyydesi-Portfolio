"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { WORDMARK, wordmarkLetters, wordmarkSketches } from "@/data/wordmark";
import { playUiSound } from "./UiSounds";

/**
 * The Home wordmark, live under the cursor, after React Bits' Tech Text: the
 * letter the cursor is over turns to its handwritten twin (wordmarkSketches)
 * as a hairline — a plain stroke, not Tech Text's dashes — inside a selection
 * frame with handles at its corners, its size written over it and specks
 * blinking round it. A letter can be dragged
 * off its place and springs back when let go; a click kicks it up, and the
 * kick runs out along its neighbours.
 *
 * Tech Text sets a string in a font; the wordmark's face isn't one the site
 * has, so each letter is drawn from its own outline in the SVG
 * (wordmarkLetters) instead. Left alone it is just the wordmark: there is no
 * sweep. `children` is the wordmark as an image, shown until the canvas has
 * drawn and for anyone who has asked for less movement; the canvas reaches
 * PAD past the box so the frame and specks have room.
 *
 * It rolls in, as the "Media" heading on matvoyce.tv does: until `igniteAt`
 * (ms from mounting) every letter waits out of sight under its line; then,
 * left to right a beat apart, each one turns up like a slot machine's reel —
 * the letter rises into place and runs past three times before it stops
 * (see ROLL_MS). It plays once.
 */

const PAD = 40;
const STROKE = 1.5;
const SPECKS = 15;
const SPRING = 320;
const BOUNCE = 0.4;
const KICK_DECAY = 0.62;
const LABEL_FONT = "13px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

/**
 * The roll in, after the "Media" heading on matvoyce.tv: each letter a reel
 * of ROLL_COPIES copies of itself, stacked a line apart under it (ROLL_GAP of
 * its height between them), turned up through its line over ROLL_MS — GSAP's
 * power3.inOut — so the letter comes up from under it and runs past three
 * times before the last copy stops on the line; each a beat after the one
 * before it, left to right.
 */
const ROLL_MS = 1800;
const ROLL_STAGGER_MS = 100;
const ROLL_COPIES = 4;
const ROLL_GAP = 0.04;

type Art = { image: HTMLCanvasElement; left: number; top: number };
type Glyph = {
  char: string;
  box: { x1: number; y1: number; x2: number; y2: number };
  offset: { x: number; y: number };
  velocity: { x: number; y: number };
  outline: number;
  fill: Art;
  line: Art;
  sketch: Art;
};
type Kick = { index: number; at: number; velocity: number };

const approach = (current: number, target: number, dt: number, seconds: number) =>
  current + (target - current) * (1 - Math.exp(-dt / seconds));

const noise = (...values: number[]) => {
  let h = 2166136261;
  for (const value of values) {
    h = Math.imul(h ^ (value | 0), 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
    h ^= h >>> 15;
  }
  return (h >>> 0) / 4294967296;
};

const signed = (value: number) => (value > 0 ? `+${value}` : value < 0 ? `−${-value}` : "0");

export function WordmarkTech({
  children,
  igniteAt = 0,
  className = "",
}: {
  children: ReactNode;
  /** When the sign powers on, in ms from mounting; `null` keeps it unlit. */
  igniteAt?: number | null;
  className?: string;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stillRef = useRef<HTMLDivElement>(null);
  const igniteRef = useRef<(at: number) => void>(() => {});

  useEffect(() => {
    if (igniteAt === null) return;
    const id = window.setTimeout(() => igniteRef.current(performance.now()), igniteAt);
    return () => window.clearTimeout(id);
  }, [igniteAt]);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const still = stillRef.current;
    const ctx = canvas?.getContext("2d");
    if (!box || !canvas || !still || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const paths = wordmarkLetters.map((letter) => new Path2D(letter.d));
    const sketches = wordmarkSketches.map((sketch) => new Path2D(sketch.d));
    let glyphs: Glyph[] = [];
    let width = 1;
    let height = 1;
    let dpr = 1;
    let raf = 0;
    let last = performance.now();
    let visible = false;
    let alive = true;
    let pulse = 0;
    let placed = false;
    let dragging = -1;
    let cursor = "";
    let drawn = false;
    // The letter last sounded, so each one ticks once as the cursor reaches it.
    let sounded = -1;
    const kicks: Kick[] = [];
    const pointer = { x: 0, y: 0, inside: false };
    const press = { x: 0, y: 0, time: 0, index: -1 };
    const grab = { x: 0, y: 0 };
    const lens = { x: 0, y: 0 };
    const frame = { x1: 0, y1: 0, x2: 0, y2: 0, alpha: 0, index: -1 };

    /**
     * The roll in: when the first letter set off, from when it is called;
     * `null` until then, which keeps every letter out of sight below its line.
     */
    let rolledFrom: number | null = null;
    let litUntil = 0;
    const ignite = (at: number) => {
      rolledFrom = at;
      litUntil = at + (wordmarkLetters.length - 1) * ROLL_STAGGER_MS + ROLL_MS;
      wake();
    };
    igniteRef.current = ignite;

    /**
     * How far a letter's reel has turned at `now`, as the shift of its first
     * copy in letter heights: 1 (just under the line) before it sets off, -3
     * (the last copy standing on the line) once it has stopped.
     */
    const reel = (i: number, now: number) => {
      if (rolledFrom === null) return 1;
      const t = Math.min(1, Math.max(0, (now - rolledFrom - i * ROLL_STAGGER_MS) / ROLL_MS));
      // GSAP's power3.inOut.
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      return 1 - ROLL_COPIES * eased;
    };

    /**
     * One letter drawn to its own small canvas: filled, as its outline, or as
     * its handwritten twin — set to the letter's height and centred across
     * its width, drawn as a hairline on the line itself.
     */
    const sprite = (i: number, stroke: boolean, sketched = false): Art => {
      const scale = width / WORDMARK.width;
      const [bx1, by1, bx2, by2] = wordmarkLetters[i].box;
      const pad = Math.ceil(STROKE * 2 + 4);
      const left = PAD + bx1 * scale - pad;
      const top = PAD + by1 * scale - pad;
      const image = document.createElement("canvas");
      image.width = Math.max(1, Math.ceil(((bx2 - bx1) * scale + pad * 2) * dpr));
      image.height = Math.max(1, Math.ceil(((by2 - by1) * scale + pad * 2) * dpr));
      const c = image.getContext("2d");
      if (!c) return { image, left, top };
      c.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr);
      c.translate(PAD, PAD);
      c.scale(scale, scale);
      if (sketched) {
        const sketch = wordmarkSketches[i];
        const fit = (by2 - by1) / sketch.height;
        c.translate(bx1 + (bx2 - bx1 - sketch.width * fit) / 2, by1);
        c.scale(fit, fit);
        c.lineJoin = "round";
        c.lineWidth = STROKE / (scale * fit);
        c.strokeStyle = WORDMARK.color;
        c.stroke(sketches[i]);
      } else if (stroke) {
        // Stroked twice as wide and the letter cut out of the middle, so the
        // line sits outside the shape at STROKE wide.
        c.lineJoin = "round";
        c.lineWidth = (STROKE * 2) / scale;
        c.strokeStyle = WORDMARK.color;
        c.stroke(paths[i]);
        c.globalCompositeOperation = "destination-out";
        c.fill(paths[i]);
      } else {
        c.fillStyle = WORDMARK.color;
        c.fill(paths[i]);
      }
      return { image, left, top };
    };

    const layout = () => {
      const scale = width / WORDMARK.width;
      const previous = glyphs;
      glyphs = wordmarkLetters.map((letter, i) => ({
        char: letter.char,
        box: {
          x1: PAD + letter.box[0] * scale,
          y1: PAD + letter.box[1] * scale,
          x2: PAD + letter.box[2] * scale,
          y2: PAD + letter.box[3] * scale,
        },
        offset: previous[i]?.offset ?? { x: 0, y: 0 },
        velocity: { x: 0, y: 0 },
        outline: 0,
        fill: sprite(i, false),
        line: sprite(i, true),
        sketch: sprite(i, true, true),
      }));
      dragging = -1;
      frame.index = -1;
    };

    /** The letter under a point, by its column, within a little of the word. */
    const glyphAt = (x: number, y: number) => {
      if (y < PAD - 24 || y > PAD + height + 24) return -1;
      let best = -1;
      let bestDistance = Infinity;
      glyphs.forEach((glyph, i) => {
        const x1 = glyph.box.x1 + glyph.offset.x;
        const x2 = glyph.box.x2 + glyph.offset.x;
        const d = x < x1 ? x1 - x : x > x2 ? x - x2 : 0;
        if (d < bestDistance) {
          bestDistance = d;
          best = i;
        }
      });
      return bestDistance < 28 ? best : -1;
    };

    const blit = (art: Art, dx: number, dy: number) => {
      ctx.drawImage(art.image, Math.round((art.left + dx) * dpr), Math.round((art.top + dy) * dpr));
    };

    const crisp = (value: number) => (Math.round(value * dpr) + 0.5) / dpr;

    const perimeterPoint = (distance: number, w: number, h: number): [number, number, number, number] => {
      let d = ((distance % (2 * (w + h))) + 2 * (w + h)) % (2 * (w + h));
      if (d < w) return [frame.x1 + d, frame.y1, 0, -1];
      d -= w;
      if (d < h) return [frame.x2, frame.y1 + d, 1, 0];
      d -= h;
      if (d < w) return [frame.x2 - d, frame.y2, 0, 1];
      d -= w;
      return [frame.x1, frame.y2 - d, -1, 0];
    };

    const drawSpecks = (a: number) => {
      const w = frame.x2 - frame.x1;
      const h = frame.y2 - frame.y1;
      if (w < 2 || h < 2) return;
      const perimeter = 2 * (w + h);
      const seed = frame.index + 1;
      const grid = 3;
      ctx.fillStyle = WORDMARK.color;
      ctx.strokeStyle = WORDMARK.color;
      for (let k = 0; k < SPECKS; k++) {
        const period = 0.5 + noise(seed, k, 11) * 1.2;
        const t = pulse / period + noise(seed, k, 17);
        const cycle = Math.floor(t);
        const life = t - cycle;
        if (life > 0.7) continue;
        const [px, py, nx, ny] = perimeterPoint(noise(seed, k, cycle) * perimeter, w, h);
        const pick = noise(seed, k, cycle, 2);
        const size = pick < 0.46 ? 2 : pick < 0.7 ? 3 : pick < 0.84 ? 5 : pick < 0.94 ? 8 : 11;
        const large = size >= 8;
        const out = (large ? 9 : 4) + Math.floor(noise(seed, k, cycle, 1) * 5) * grid;
        const x = frame.x1 + Math.round((px + nx * out - frame.x1) / grid) * grid;
        const y = frame.y1 + Math.round((py + ny * out - frame.y1) / grid) * grid;
        const tone = noise(seed, k, cycle, 3);
        const blink = life < 0.06 || (life > 0.32 && life < 0.36) ? 0.35 : 1;
        ctx.globalAlpha = a * (large ? 0.3 + 0.4 * tone : 0.3 + 0.6 * tone) * blink;
        const left = Math.round(x - size / 2);
        const top = Math.round(y - size / 2);
        if (tone < 0.26 || (large && tone < 0.78)) {
          ctx.strokeRect(left + 0.5, top + 0.5, size, size);
          if (large && tone > 0.5) ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
        } else {
          ctx.fillRect(left, top, size, size);
        }
      }
      // Two runners chasing round the frame.
      for (let j = 0; j < 2; j++) {
        const head = (pulse * 0.42 + j * 0.5) * perimeter;
        for (let i = 0; i < 4; i++) {
          const [x, y] = perimeterPoint(head - i * 6, w, h);
          const size = i === 0 ? 3 : 2;
          ctx.globalAlpha = a * [0.95, 0.55, 0.32, 0.16][i];
          ctx.fillRect(Math.round(x - size / 2), Math.round(y - size / 2), size, size);
        }
      }
      ctx.globalAlpha = 1;
    };

    const drawFrame = () => {
      const glyph = glyphs[frame.index];
      if (!glyph || frame.alpha < 0.01) return;
      const a = frame.alpha;
      const x1 = crisp(frame.x1);
      const y1 = crisp(frame.y1);
      const x2 = crisp(frame.x2);
      const y2 = crisp(frame.y2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = WORDMARK.color;
      ctx.strokeStyle = WORDMARK.color;
      ctx.lineWidth = 1;

      // Dragged off its place: a dashed tether back to where it belongs.
      const moved = Math.hypot(glyph.offset.x, glyph.offset.y);
      if (moved > 1) {
        const hx = (glyph.box.x1 + glyph.box.x2) / 2;
        const hy = (glyph.box.y1 + glyph.box.y2) / 2;
        ctx.beginPath();
        ctx.moveTo(hx, hy);
        ctx.lineTo(hx + glyph.offset.x, hy + glyph.offset.y);
        ctx.setLineDash([3, 4]);
        ctx.globalAlpha = 0.45 * a;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.rect(Math.round(hx) - 2, Math.round(hy) - 2, 4, 4);
        ctx.globalAlpha = 0.7 * a;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.rect(x1, y1, x2 - x1, y2 - y1);
      ctx.globalAlpha = 0.5 * a;
      ctx.stroke();
      ctx.beginPath();
      for (const [cx, cy] of [
        [x1, y1],
        [x2, y1],
        [x2, y2],
        [x1, y2],
      ]) {
        ctx.rect(Math.round(cx) - 2, Math.round(cy) - 2, 5, 5);
      }
      ctx.globalAlpha = 0.95 * a;
      ctx.fill();
      ctx.globalAlpha = 1;

      drawSpecks(a);

      ctx.font = LABEL_FONT;
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.fillStyle = WORDMARK.color;
      ctx.globalAlpha = 0.62 * a;
      const label =
        moved > 1
          ? `${signed(Math.round(glyph.offset.x))}, ${signed(Math.round(-glyph.offset.y))}`
          : `${glyph.char}  ${Math.round(glyph.box.x2 - glyph.box.x1)} × ${Math.round(glyph.box.y2 - glyph.box.y1)}`;
      ctx.fillText(label, Math.round(frame.x1), Math.round(frame.y1) - 8);
      ctx.globalAlpha = 1;
    };

    const kick = (index: number) => {
      const strength = height * 11;
      kicks.push({ index, at: pulse, velocity: strength });
      for (let d = 1; d < glyphs.length; d++) {
        const velocity = strength * KICK_DECAY ** d;
        if (velocity < 30) break;
        for (const j of [index - d, index + d]) {
          if (j >= 0 && j < glyphs.length) kicks.push({ index: j, at: pulse + d * 0.055, velocity });
        }
      }
      wake();
    };

    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const damping = 2 * Math.sqrt(SPRING) * (1 - BOUNCE * 0.96);
      pulse += dt;

      const active = pointer.inside || dragging >= 0;
      if (active && !placed) {
        lens.x = pointer.x;
        lens.y = pointer.y;
      }
      if (active) {
        lens.x = approach(lens.x, pointer.x, dt, 0.05);
        lens.y = approach(lens.y, pointer.y, dt, 0.05);
      }
      placed = active;

      for (let k = kicks.length - 1; k >= 0; k--) {
        if (kicks[k].at > pulse) continue;
        const glyph = glyphs[kicks[k].index];
        if (glyph) glyph.velocity.y -= kicks[k].velocity;
        kicks.splice(k, 1);
      }

      let moving = false;
      glyphs.forEach((glyph, i) => {
        if (i === dragging) {
          glyph.offset.x = approach(glyph.offset.x, pointer.x - grab.x, dt, 0.03);
          glyph.offset.y = approach(glyph.offset.y, pointer.y - grab.y, dt, 0.03);
          glyph.velocity.x = 0;
          glyph.velocity.y = 0;
          moving = true;
          return;
        }
        const { offset, velocity } = glyph;
        if (Math.abs(offset.x) < 0.05 && Math.abs(offset.y) < 0.05 && Math.hypot(velocity.x, velocity.y) < 0.5) {
          offset.x = 0;
          offset.y = 0;
          velocity.x = 0;
          velocity.y = 0;
          return;
        }
        velocity.x += (-SPRING * offset.x - damping * velocity.x) * dt;
        velocity.y += (-SPRING * offset.y - damping * velocity.y) * dt;
        offset.x += velocity.x * dt;
        offset.y += velocity.y * dt;
        moving = true;
      });

      const focus = dragging >= 0 ? dragging : active ? glyphAt(lens.x, lens.y) : -1;
      // Each letter the cursor comes onto sounds like a destination in the
      // menu does under the pointer.
      if (focus !== sounded) {
        if (focus >= 0 && dragging < 0) playUiSound("menu_hover");
        sounded = focus;
      }
      if (focus >= 0) {
        const glyph = glyphs[focus];
        const bx1 = glyph.box.x1 + glyph.offset.x - 6;
        const by1 = glyph.box.y1 + glyph.offset.y - 6;
        const bx2 = glyph.box.x2 + glyph.offset.x + 6;
        const by2 = glyph.box.y2 + glyph.offset.y + 6;
        if (frame.index < 0 || frame.alpha < 0.02) {
          frame.x1 = bx1;
          frame.y1 = by1;
          frame.x2 = bx2;
          frame.y2 = by2;
        }
        const glide = focus === dragging ? 0.02 : 0.08;
        frame.x1 = approach(frame.x1, bx1, dt, glide);
        frame.y1 = approach(frame.y1, by1, dt, glide);
        frame.x2 = approach(frame.x2, bx2, dt, glide);
        frame.y2 = approach(frame.y2, by2, dt, glide);
        frame.index = focus;
      }
      frame.alpha = approach(frame.alpha, focus >= 0 ? 1 : 0, dt, 0.1);

      glyphs.forEach((glyph, i) => {
        const target = i === focus && i !== dragging ? 1 : 0;
        glyph.outline = approach(glyph.outline, target, dt, 0.09);
        if (Math.abs(glyph.outline - target) > 0.002) moving = true;
        else glyph.outline = target;
      });

      const hovering = focus >= 0 && pointer.inside;
      const nextCursor = dragging >= 0 ? "grabbing" : hovering ? "grab" : "";
      if (nextCursor !== cursor) {
        cursor = nextCursor;
        box.style.cursor = nextCursor;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // A letter pulled off its place leaves its outline behind, fading in as it goes.
      for (const glyph of glyphs) {
        const moved = Math.hypot(glyph.offset.x, glyph.offset.y);
        if (moved > 1) {
          ctx.globalAlpha = Math.min(1, moved / 24) * 0.55;
          blit(glyph.line, 0, 0);
          ctx.globalAlpha = 1;
        }
      }
      glyphs.forEach((glyph, i) => {
        // Rolling in, the letter is its reel: copies of itself a line apart,
        // slid up through the line and cut off at its top and foot. Once it
        // has stopped, the letter is its fill, and the hover's handwritten
        // twin wins over that.
        const shift = reel(i, now);
        if (shift !== -(ROLL_COPIES - 1)) {
          const line = height + ROLL_GAP * height;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, PAD * dpr, canvas.width, height * dpr);
          ctx.clip();
          for (let k = 0; k < ROLL_COPIES; k++) {
            const dy = (shift + k) * line;
            if (Math.abs(dy) < line) blit(glyph.fill, glyph.offset.x, glyph.offset.y + dy);
          }
          ctx.restore();
          return;
        }
        if (glyph.outline < 0.999) {
          ctx.globalAlpha = 1 - glyph.outline;
          blit(glyph.fill, glyph.offset.x, glyph.offset.y);
        }
        if (glyph.outline > 0.001) {
          ctx.globalAlpha = glyph.outline;
          blit(glyph.sketch, glyph.offset.x, glyph.offset.y);
        }
        ctx.globalAlpha = 1;
      });
      drawFrame();

      if (!drawn) {
        // The canvas now shows the wordmark: the picture under it can go.
        drawn = true;
        still.style.visibility = "hidden";
      }

      const settling =
        moving || kicks.length > 0 || (frame.alpha > 0.01 && frame.alpha < 0.99) || now < litUntil;
      if ((active || settling || frame.alpha > 0.01) && visible && alive) raf = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (raf || !visible || !alive) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const resize = () => {
      width = Math.max(1, box.clientWidth);
      height = Math.max(1, box.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round((width + PAD * 2) * dpr);
      canvas.height = Math.round((height + PAD * 2) * dpr);
      layout();
      wake();
    };

    const locate = (e: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      pointer.x = e.clientX - rect.left + PAD;
      pointer.y = e.clientY - rect.top + PAD;
    };
    const onMove = (e: PointerEvent) => {
      locate(e);
      pointer.inside = true;
      wake();
    };
    const onLeave = () => {
      if (dragging >= 0) return;
      pointer.inside = false;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      locate(e);
      pointer.inside = true;
      const primary = e.pointerType !== "mouse" || e.button === 0;
      const index = primary ? glyphAt(pointer.x, pointer.y) : -1;
      press.x = pointer.x;
      press.y = pointer.y;
      press.time = performance.now();
      press.index = index;
      if (index >= 0) {
        dragging = index;
        grab.x = pointer.x - glyphs[index].offset.x;
        grab.y = pointer.y - glyphs[index].offset.y;
        box.setPointerCapture?.(e.pointerId);
      }
      wake();
    };
    const onUp = (e: PointerEvent) => {
      if (dragging >= 0) {
        dragging = -1;
        box.releasePointerCapture?.(e.pointerId);
        const rect = box.getBoundingClientRect();
        pointer.inside =
          e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
      }
      // A press that didn't travel is a click: kick the letter.
      if (e.type === "pointerup" && press.index >= 0 && performance.now() - press.time < 450) {
        const rect = box.getBoundingClientRect();
        if (Math.hypot(e.clientX - rect.left + PAD - press.x, e.clientY - rect.top + PAD - press.y) < 6) {
          kick(press.index);
        }
      }
      press.index = -1;
      wake();
    };

    box.addEventListener("pointermove", onMove, { passive: true });
    box.addEventListener("pointerenter", onMove, { passive: true });
    box.addEventListener("pointerdown", onDown, { passive: true });
    box.addEventListener("pointerup", onUp, { passive: true });
    box.addEventListener("pointercancel", onUp, { passive: true });
    box.addEventListener("pointerleave", onLeave, { passive: true });
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(box);
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      wake();
    });
    intersectionObserver.observe(box);
    resize();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      box.style.cursor = "";
      still.style.visibility = "";
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerenter", onMove);
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("pointerup", onUp);
      box.removeEventListener("pointercancel", onUp);
      box.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={boxRef} className={`relative size-full touch-pan-y select-none ${className}`}>
      <div ref={stillRef} className="absolute inset-0">
        {children}
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute"
        style={{ left: -PAD, top: -PAD, width: `calc(100% + ${PAD * 2}px)`, height: `calc(100% + ${PAD * 2}px)` }}
      />
    </div>
  );
}
