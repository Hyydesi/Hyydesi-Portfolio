"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * A card that turns to paper under the cursor, after the posters on
 * ninefiveseven's Process stack: hovered, the card is lifted off the page as a
 * sheet pinned along its top edge — a small Verlet cloth drawn with WebGL — that
 * flutters, bows toward the viewer, curls up where the cursor is and is swept
 * along by it. Let go, it is drawn back flat, and once it lies exactly where
 * the card was the card itself is shown again.
 *
 * Left alone, while it is on screen, it doesn't lie quite still: a light
 * breeze (IDLE_BREEZE) keeps the sheet stirring, its free edge lifting and
 * settling a little, the way a pinned print moves in a room with a window
 * open. Off screen it lies flat and the card is shown, so nothing runs.
 *
 * The sheet is printed with the card: on the way in its contents are painted
 * to a canvas off what is on screen — backgrounds, pictures, hairlines and each
 * character where the browser set it — so it is the same card, not a copy of
 * it to keep in step. That covers what the portrait card is made of; it isn't
 * a general DOM renderer.
 *
 * The card's contents are `children`, laid in a box filling the wrapper, which
 * carries the size and the place (`className`). The sheet waits while
 * anything inside is still clipped — a reveal under way. Touch gets the
 * breeze but not the hover; someone who has asked for less movement gets
 * neither.
 */

/** Particles across and down; 15 × 18 cells keep the portrait card's 364:435. */
const COLS = 16;
const ROWS = 19;

/** How far past the card the sheet may swing, as a share of its size. */
const SPILL_X = 0.5;
const SPILL_TOP = 0.3;
const SPILL_BOTTOM = 0.5;

/** The camera's distance, in px: how much a lifted corner grows. */
const EYE = 1400;

const STEP_MS = 1000 / 60;
/** Loose while hovered; let go, it is damped hard so it lies down rather than wobbling. */
const DAMP_HELD = 0.965;
const DAMP_LET_GO = 0.84;
/** How hard each particle is drawn home: a little while hovered, firmly after. */
const HOME_HELD = 0.0012;
const HOME_LET_GO = 0.07;
/** The cursor's reach, as a share of the card's width, and how hard it lifts. */
const REACH = 0.5;
const LIFT = 0.55;
const SWEEP = 0.3;
/**
 * The breeze while it is left alone, as a share of a hover's wind, and how
 * much looser it lets the paper hang than a sheet being drawn back flat:
 * enough to flutter, not so much it ever seems to be hovered.
 */
const IDLE_BREEZE = 0.55;
const IDLE_LOOSE = 1.7;

export function PaperCard({ className, children }: { className?: string; children: ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const face = faceRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !face || !canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const gl = (canvas.getContext("webgl2", { antialias: true, premultipliedAlpha: true }) ??
      canvas.getContext("webgl", { antialias: true, premultipliedAlpha: true })) as
      | WebGLRenderingContext
      | WebGL2RenderingContext
      | null;
    if (!gl) return;
    const sheet = makeSheet(gl);
    if (!sheet) return;

    let hovered = false;
    let inView = false;
    let active = false;
    let frame = 0;
    let wind = 0;
    let breeze = 0;
    let retry = 0;
    let letGoAt = 0;
    let lastT = 0;
    let acc = 0;
    let textureKey = "";
    const mouse = { x: 0, y: 0 };
    const sweep = { x: 0, y: 0, lastX: 0, lastY: 0 };

    const ready = () => {
      const img = face.querySelector("img");
      if (img && !(img.complete && img.naturalWidth)) return false;
      return ![...face.querySelectorAll<HTMLElement>("*")].some(
        (el) => el.style.clipPath && el.style.clipPath !== "none",
      );
    };

    const activate = () => {
      if (active) return;
      if (!ready()) {
        // Still arriving: try again shortly, as long as there's reason to.
        window.clearTimeout(retry);
        if (inView || hovered) retry = window.setTimeout(activate, 250);
        return;
      }
      const box = face.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const key = `${box.width}x${box.height}@${dpr}`;
      if (key !== textureKey) {
        sheet.setTexture(paint(face, Math.min(3, dpr * 1.5)));
        textureKey = key;
      }
      const view = { w: box.width * (1 + 2 * SPILL_X), h: box.height * (1 + SPILL_TOP + SPILL_BOTTOM) };
      canvas.width = Math.round(view.w * dpr);
      canvas.height = Math.round(view.h * dpr);
      sheet.layout(box.width, box.height, view, { x: box.width * SPILL_X, y: box.height * SPILL_TOP });
      active = true;
      wind = 0;
      breeze = 0;
      lastT = 0;
      acc = 0;
      sweep.lastX = mouse.x;
      sweep.lastY = mouse.y;
      sweep.x = sweep.y = 0;
      canvas.style.display = "block";
      frame = requestAnimationFrame(tick);
    };

    const deactivate = () => {
      active = false;
      cancelAnimationFrame(frame);
      face.style.visibility = "";
      canvas.style.display = "";
    };

    const tick = (now: number) => {
      if (!active) return;
      frame = requestAnimationFrame(tick);
      const t = now / 1000;
      // Fixed steps, so the sheet moves the same at any refresh rate.
      acc = Math.min(acc + (lastT ? now - lastT : STEP_MS), STEP_MS * 4);
      lastT = now;
      while (acc >= STEP_MS) {
        wind += ((hovered ? 1 : 0) - wind) * (hovered ? 0.05 : 0.08);
        breeze += ((inView ? IDLE_BREEZE : 0) - breeze) * 0.02;
        // The cursor's own travel, smoothed, is what sweeps the paper along.
        sweep.x = sweep.x * 0.8 + (mouse.x - sweep.lastX) * 0.2;
        sweep.y = sweep.y * 0.8 + (mouse.y - sweep.lastY) * 0.2;
        sweep.lastX = mouse.x;
        sweep.lastY = mouse.y;
        sheet.simulate(t, wind, breeze, mouse, sweep);
        acc -= STEP_MS;
      }
      sheet.draw();
      // Only hide the card once the sheet has been drawn over it.
      face.style.visibility = "hidden";
      if (!hovered && !inView && wind < 0.01 && (sheet.settled() || now - letGoAt > 3000)) deactivate();
    };

    // The breeze runs only while the card is on screen.
    const seen = new IntersectionObserver(([entry]) => {
      inView = !!entry?.isIntersecting;
      if (inView) activate();
      else letGoAt = performance.now();
    });
    seen.observe(wrap);

    const track = (e: PointerEvent) => {
      const r = face.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onEnter = (e: PointerEvent) => {
      if (!canHover || e.pointerType === "touch") return;
      track(e);
      hovered = true;
      activate();
    };
    const onMove = (e: PointerEvent) => {
      if (!canHover || e.pointerType === "touch") return;
      track(e);
      hovered = true;
      // The pointer may have come in while the card was still arriving.
      activate();
    };
    const onLeave = () => {
      hovered = false;
      letGoAt = performance.now();
    };

    wrap.addEventListener("pointerenter", onEnter);
    wrap.addEventListener("pointermove", onMove);
    wrap.addEventListener("pointerleave", onLeave);
    return () => {
      wrap.removeEventListener("pointerenter", onEnter);
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      seen.disconnect();
      window.clearTimeout(retry);
      deactivate();
      sheet.dispose();
    };
  }, []);

  return (
    <div ref={wrapRef} className={className}>
      <div ref={faceRef} className="absolute inset-0">
        {children}
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute z-10 hidden"
        style={{
          left: `${-SPILL_X * 100}%`,
          top: `${-SPILL_TOP * 100}%`,
          width: `${(1 + 2 * SPILL_X) * 100}%`,
          height: `${(1 + SPILL_TOP + SPILL_BOTTOM) * 100}%`,
        }}
      />
    </div>
  );
}

/* ---- printing the card ------------------------------------------------- */

/**
 * The card as it stands on screen, painted to a canvas `scale` times its CSS
 * size: each box's background and hairline, pictures cropped as `object-fit:
 * cover` crops them, and each character at the place the browser set it.
 */
function paint(root: HTMLElement, scale: number) {
  const box = root.getBoundingClientRect();
  const out = document.createElement("canvas");
  out.width = Math.round(box.width * scale);
  out.height = Math.round(box.height * scale);
  const x = out.getContext("2d");
  if (!x) return out;
  x.scale(out.width / box.width, out.height / box.height);
  x.translate(-box.left, -box.top);
  x.beginPath();
  x.rect(box.left, box.top, box.width, box.height);
  x.clip();

  const range = document.createRange();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node instanceof Text) {
      paintText(x, node, range, root);
      continue;
    }
    if (!(node instanceof HTMLElement) || node instanceof HTMLCanvasElement) continue;
    const cs = getComputedStyle(node);
    if (cs.display === "none" || cs.visibility === "hidden" || cs.opacity === "0") continue;
    const r = node.getBoundingClientRect();

    if (!/^(transparent|rgba\(0, 0, 0, 0\))$/.test(cs.backgroundColor)) {
      x.fillStyle = cs.backgroundColor;
      x.fillRect(r.left, r.top, r.width, r.height);
    }

    if (node instanceof HTMLImageElement && node.naturalWidth) {
      const fit = Math.max(r.width / node.naturalWidth, r.height / node.naturalHeight);
      const w = node.naturalWidth * fit;
      const h = node.naturalHeight * fit;
      x.save();
      x.beginPath();
      x.rect(r.left, r.top, r.width, r.height);
      x.clip();
      x.drawImage(node, r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h);
      x.restore();
    }

    const border = parseFloat(cs.borderTopWidth);
    if (border > 0 && cs.borderTopStyle !== "none") {
      x.strokeStyle = cs.borderTopColor;
      x.lineWidth = border;
      x.strokeRect(r.left + border / 2, r.top + border / 2, r.width - border, r.height - border);
    }
  }
  return out;
}

function paintText(x: CanvasRenderingContext2D, node: Text, range: Range, root: HTMLElement) {
  const el = node.parentElement;
  if (!el) return;
  const cs = getComputedStyle(el);
  if (cs.visibility === "hidden") return;
  x.save();
  x.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  x.fillStyle = cs.color;
  x.textBaseline = "alphabetic";
  // The name over the photo is laid on with plus-lighter, canvas's "lighter".
  for (let at: HTMLElement | null = el; at && at !== root; at = at.parentElement) {
    if (getComputedStyle(at).mixBlendMode === "plus-lighter") {
      x.globalCompositeOperation = "lighter";
      break;
    }
  }
  const upper = cs.textTransform === "uppercase";
  const lower = cs.textTransform === "lowercase";
  const text = node.data;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/\s/.test(ch)) continue;
    range.setStart(node, i);
    range.setEnd(node, i + 1);
    const rect = range.getClientRects()[0];
    if (!rect) continue;
    const glyph = upper ? ch.toUpperCase() : lower ? ch.toLowerCase() : ch;
    const m = x.measureText(glyph);
    const ascent = m.fontBoundingBoxAscent;
    const descent = m.fontBoundingBoxDescent;
    // The rect is the font's content area; the baseline sits its ascent down.
    x.fillText(glyph, rect.left, rect.top + (rect.height - ascent - descent) / 2 + ascent);
  }
  x.restore();
}

/* ---- the sheet --------------------------------------------------------- */

type Point = { x: number; y: number };

function makeSheet(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const COUNT = COLS * ROWS;
  const P = new Float32Array(COUNT * 3); // where each particle is
  const Q = new Float32Array(COUNT * 3); // where it was a step ago (Verlet)
  const R = new Float32Array(COUNT * 3); // where it lies flat, as the card
  const NOR = new Float32Array(COUNT * 3);
  const UV = new Float32Array(COUNT * 2);
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const k = r * COLS + c;
      UV[k * 2] = c / (COLS - 1);
      UV[k * 2 + 1] = r / (ROWS - 1);
    }
  const index: number[] = [];
  for (let r = 0; r < ROWS - 1; r++)
    for (let c = 0; c < COLS - 1; c++) {
      const a = r * COLS + c;
      const b = a + 1;
      const d = a + COLS;
      const e = d + 1;
      index.push(a, d, b, b, d, e);
    }

  // Springs: neighbours hold the sheet together, diagonals stop it shearing,
  // and the ones two apart give it the body of card stock rather than silk.
  const links: number[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const a = r * COLS + c;
      if (c < COLS - 1) links.push(a, a + 1, 1);
      if (r < ROWS - 1) links.push(a, a + COLS, 1);
      if (c < COLS - 1 && r < ROWS - 1) links.push(a, a + COLS + 1, 0.8, a + 1, a + COLS, 0.8);
      if (c < COLS - 2) links.push(a, a + 2, 0.4);
      if (r < ROWS - 2) links.push(a, a + 2 * COLS, 0.4);
    }
  const L = links.length / 3;
  const LA = new Uint16Array(L);
  const LB = new Uint16Array(L);
  const LK = new Float32Array(L);
  const LR = new Float32Array(L);
  for (let i = 0; i < L; i++) {
    LA[i] = links[i * 3];
    LB[i] = links[i * 3 + 1];
    LK[i] = links[i * 3 + 2];
  }

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  };
  const vs = compile(
    gl.VERTEX_SHADER,
    `attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUv;
    uniform vec2 uView; uniform vec2 uOffset; uniform vec2 uEye;
    varying vec2 vUv; varying vec3 vNor;
    void main() {
      float k = ${EYE.toFixed(1)} / (${EYE.toFixed(1)} - aPos.z);
      vec2 p = uEye + (aPos.xy - uEye) * k + uOffset;
      gl_Position = vec4(p.x / uView.x * 2.0 - 1.0, 1.0 - p.y / uView.y * 2.0, -aPos.z / 4000.0, 1.0);
      vUv = aUv; vNor = aNor;
    }`,
  );
  // Lit from the top left, and scaled so a sheet lying flat comes out exactly
  // the card's own colours — the hand-over either way doesn't show.
  const fs = compile(
    gl.FRAGMENT_SHADER,
    `precision mediump float;
    uniform sampler2D uTex;
    varying vec2 vUv; varying vec3 vNor;
    void main() {
      vec3 n = normalize(vNor);
      float back = step(n.z, 0.0);
      n = mix(n, -n, back);
      vec3 l = normalize(vec3(-0.35, -0.55, 0.76));
      vec3 h = normalize(l + vec3(0.0, 0.0, 1.0));
      float light = 0.42 + 0.58 * max(dot(n, l), 0.0) / l.z;
      float spec = max(pow(max(dot(n, h), 0.0), 40.0) - pow(h.z, 40.0), 0.0) * 0.3;
      vec3 tex = mix(texture2D(uTex, vUv).rgb, vec3(0.9, 0.91, 0.89), back);
      gl_FragColor = vec4(min(tex * light + spec, vec3(1.0)), 1.0);
    }`,
  );
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buffers: WebGLBuffer[] = [];
  const buffer = (data: Float32Array, attr: string, size: number, usage: number) => {
    const b = gl.createBuffer()!;
    buffers.push(b);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    const loc = gl.getAttribLocation(prog, attr);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    return b;
  };
  const posBuf = buffer(P, "aPos", 3, gl.DYNAMIC_DRAW);
  const norBuf = buffer(NOR, "aNor", 3, gl.DYNAMIC_DRAW);
  buffer(UV, "aUv", 2, gl.STATIC_DRAW);
  const ib = gl.createBuffer()!;
  buffers.push(ib);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
  const uView = gl.getUniformLocation(prog, "uView");
  const uOffset = gl.getUniformLocation(prog, "uOffset");
  const uEye = gl.getUniformLocation(prog, "uEye");
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  const texture = gl.createTexture();
  const mipmaps = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
  const setTexture = (source: HTMLCanvasElement) => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    // WebGL 1 can't mipmap a texture whose sides aren't powers of two.
    if (mipmaps) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };

  let W = 0;
  let H = 0;
  let view = { w: 0, h: 0 };
  let offset = { x: 0, y: 0 };

  /** Lay the sheet flat over a card W × H, with the canvas reaching `offset` past it. */
  const layout = (w: number, h: number, v: { w: number; h: number }, o: Point) => {
    W = w;
    H = h;
    view = v;
    offset = o;
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const k = (r * COLS + c) * 3;
        R[k] = (c / (COLS - 1)) * W;
        R[k + 1] = (r / (ROWS - 1)) * H;
        R[k + 2] = 0;
      }
    P.set(R);
    Q.set(R);
    for (let i = 0; i < L; i++) {
      const a = LA[i] * 3;
      const b = LB[i] * 3;
      LR[i] = Math.hypot(R[b] - R[a], R[b + 1] - R[a + 1]);
    }
  };

  /**
   * One step. `wind` is the hover, eased in and out: it alone brings the
   * cursor's lift and sweep. `breeze` is the stir it has when left alone. The
   * air the sheet hangs in is whichever is stronger.
   */
  const simulate = (t: number, wind: number, breeze: number, mouse: Point, sweep: Point) => {
    const air = Math.max(wind, breeze);
    const loose = Math.min(1, Math.max(wind, breeze * IDLE_LOOSE));
    // The top edge is held as if pinched along its width: it bows toward the
    // viewer, leans the way the cursor is moving and ripples a little.
    const lean = Math.max(-0.08, Math.min(0.08, sweep.x * 0.01)) * wind;
    for (let c = 0; c < COLS; c++) {
      const k = c * 3;
      const u = c / (COLS - 1);
      const off = R[k] - W / 2;
      P[k] = W / 2 + off * Math.cos(lean);
      P[k + 1] = off * Math.sin(lean) + Math.sin(t * 1.7 + c * 0.5) * 1.2 * air;
      P[k + 2] = (Math.sin(u * Math.PI) * 22 + Math.sin(t * 1.3 + c * 0.4) * 4) * air;
      Q[k] = P[k];
      Q[k + 1] = P[k + 1];
      Q[k + 2] = P[k + 2];
    }

    const home = HOME_HELD + (HOME_LET_GO - HOME_HELD) * (1 - loose);
    const damp = DAMP_HELD + (DAMP_LET_GO - DAMP_HELD) * (1 - loose);
    const reach = (W * REACH) ** 2;
    for (let r = 1; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const k = (r * COLS + c) * 3;
        const fr = r / (ROWS - 1);
        const vx = (P[k] - Q[k]) * damp;
        const vy = (P[k + 1] - Q[k + 1]) * damp;
        const vz = (P[k + 2] - Q[k + 2]) * damp;
        Q[k] = P[k];
        Q[k + 1] = P[k + 1];
        Q[k + 2] = P[k + 2];

        let fx = (R[k] - P[k]) * home;
        let fy = (R[k + 1] - P[k + 1]) * home;
        let fz = -P[k + 2] * home;

        // A breeze, freer the further from the pin.
        fx += Math.sin(t * 0.9 + r * 0.25) * 0.03 * air * fr;
        fz +=
          (Math.sin(t * 1.8 + r * 0.42 + c * 0.22) + Math.sin(t * 2.9 - r * 0.3 + c * 0.15)) *
          0.22 *
          air *
          fr;

        // Near the cursor the paper lifts toward it and is carried along.
        const dx = mouse.x - R[k];
        const dy = mouse.y - R[k + 1];
        const near = 1 - (dx * dx + dy * dy) / reach;
        if (near > 0) {
          const f = near * near * wind;
          fz += LIFT * f * fr * fr;
          fx += sweep.x * SWEEP * f;
          fy += sweep.y * SWEEP * f;
        }

        P[k] += vx + fx;
        P[k + 1] += vy + fy;
        P[k + 2] += vz + fz;
      }

    for (let it = 0; it < 6; it++)
      for (let i = 0; i < L; i++) {
        const a = LA[i] * 3;
        const b = LB[i] * 3;
        const dx = P[b] - P[a];
        const dy = P[b + 1] - P[a + 1];
        const dz = P[b + 2] - P[a + 2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        const pa = LA[i] < COLS; // the top row is pinned
        const pb = LB[i] < COLS;
        const f = ((d - LR[i]) / d) * LK[i] * (pa || pb ? 1 : 0.5);
        if (!pa) {
          P[a] += dx * f;
          P[a + 1] += dy * f;
          P[a + 2] += dz * f;
        }
        if (!pb) {
          P[b] -= dx * f;
          P[b + 1] -= dy * f;
          P[b + 2] -= dz * f;
        }
      }
  };

  /** Lying flat and still, within a fraction of a pixel. */
  const settled = () => {
    for (let i = 0; i < P.length; i++) {
      if (Math.abs(P[i] - R[i]) > 0.25 || Math.abs(P[i] - Q[i]) > 0.05) return false;
    }
    return true;
  };

  const normals = () => {
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        const k = (r * COLS + c) * 3;
        const l = (r * COLS + Math.max(0, c - 1)) * 3;
        const rt = (r * COLS + Math.min(COLS - 1, c + 1)) * 3;
        const u = (Math.max(0, r - 1) * COLS + c) * 3;
        const d = (Math.min(ROWS - 1, r + 1) * COLS + c) * 3;
        const ax = P[rt] - P[l];
        const ay = P[rt + 1] - P[l + 1];
        const az = P[rt + 2] - P[l + 2];
        const bx = P[d] - P[u];
        const by = P[d + 1] - P[u + 1];
        const bz = P[d + 2] - P[u + 2];
        NOR[k] = ay * bz - az * by;
        NOR[k + 1] = az * bx - ax * bz;
        NOR[k + 2] = ax * by - ay * bx;
      }
  };

  const draw = () => {
    normals();
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, P);
    gl.bindBuffer(gl.ARRAY_BUFFER, norBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, NOR);
    gl.uniform2f(uView, view.w, view.h);
    gl.uniform2f(uOffset, offset.x, offset.y);
    gl.uniform2f(uEye, W / 2, H / 2);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
  };

  const dispose = () => {
    buffers.forEach((b) => gl.deleteBuffer(b));
    gl.deleteTexture(texture);
    gl.deleteProgram(prog);
  };

  return { layout, setTexture, simulate, settled, draw, dispose };
}
