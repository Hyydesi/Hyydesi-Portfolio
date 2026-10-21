"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * A live page of the site in a frame, drawn at the width a visitor saw it and
 * scaled to fit, with a canvas over it for heat, clicks or a replayed cursor.
 * The frame takes no pointer: the wheel over the stage scrolls it, and in a
 * replay the scroll is driven from outside (`scrollTop`).
 *
 * Beside it, the attention strip: the whole page top to bottom, each band
 * shaded by how long it sat on screen, with the frame's window marked on it.
 */

const MAX_STAGE_H = 720;

export type View = { scrollY: number; scale: number; width: number; height: number; docH: number };

export function Stage({
  path,
  width,
  height,
  draw,
  scrollTop,
  dwell,
}: {
  path: string;
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, view: View) => void;
  /** Drives the frame's scroll (a replay); free wheel scrolling when absent. */
  scrollTop?: number;
  dwell?: number[];
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [boxW, setBoxW] = useState(0);
  const [view, setView] = useState<View>({ scrollY: 0, scale: 1, width, height, docH: height });
  // Fits the box's width, and never taller than most screens can show.
  const scale = boxW ? Math.min(1, boxW / width, MAX_STAGE_H / height) : 0;

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(([entry]) => setBoxW(entry.contentRect.width));
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const frameWindow = () => frameRef.current?.contentWindow ?? null;

  const readView = useCallback(() => {
    const win = frameWindow();
    let docH = height;
    let scrollY = 0;
    try {
      docH = Math.max(win?.document.documentElement.scrollHeight ?? height, height);
      scrollY = win?.scrollY ?? 0;
    } catch {}
    setView({ scrollY, scale, width, height, docH });
  }, [height, scale, width]);

  // Follow the frame's own scrolling, and re-read once it has loaded.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    let win: Window | null = null;
    const attach = () => {
      win?.removeEventListener("scroll", readView);
      win = frame.contentWindow;
      win?.addEventListener("scroll", readView, { passive: true });
      readView();
      // Late layout (pictures, fonts) grows the page after load.
      window.setTimeout(readView, 1200);
    };
    frame.addEventListener("load", attach);
    attach();
    return () => {
      frame.removeEventListener("load", attach);
      win?.removeEventListener("scroll", readView);
    };
  }, [readView, path]);

  // The wheel over the stage scrolls the frame, not the dashboard.
  useEffect(() => {
    const box = boxRef.current;
    if (!box || scrollTop !== undefined) return;
    const onWheel = (event: WheelEvent) => {
      const win = frameWindow();
      if (!win || !scale) return;
      event.preventDefault();
      win.scrollBy({ top: event.deltaY / scale, behavior: "instant" });
    };
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => box.removeEventListener("wheel", onWheel);
  }, [scale, scrollTop]);

  useEffect(() => {
    if (scrollTop === undefined) return;
    frameWindow()?.scrollTo({ top: scrollTop, behavior: "instant" });
  }, [scrollTop]);

  // Paint the overlay whenever the view or what to draw changes.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !scale) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = width * scale;
    const cssH = height * scale;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    draw(ctx, { ...view, scale, width, height });
  }, [draw, view, scale, width, height]);

  const stageH = height * scale;
  const maxDwell = Math.max(0.001, ...(dwell ?? [0]));

  const jumpTo = (event: React.MouseEvent<HTMLDivElement>) => {
    if (scrollTop !== undefined) return;
    const box = event.currentTarget.getBoundingClientRect();
    const at = (event.clientY - box.top) / box.height;
    frameWindow()?.scrollTo({ top: at * view.docH - height / 2, behavior: "instant" });
  };

  return (
    <div className="stage-wrap" style={dwell ? undefined : { gridTemplateColumns: "minmax(0, 1fr)" }}>
      {dwell ? (
        <div
          className="stage-strip"
          style={{ height: stageH, cursor: scrollTop === undefined ? "pointer" : "default" }}
          onClick={jumpTo}
          title="Attention: how long each part of the page was on screen. Click to jump there."
        >
          {dwell.map((v, i) => (
            <div
              key={i}
              style={{
                height: `${100 / dwell.length}%`,
                background: `var(--seq-${v === 0 ? 0 : Math.max(1, Math.ceil((v / maxDwell) * 7))})`,
              }}
            />
          ))}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: `${(view.scrollY / view.docH) * 100}%`,
              height: `${Math.min(100, (height / view.docH) * 100)}%`,
              boxShadow: "inset 0 0 0 2px var(--ink)",
              borderRadius: 4,
            }}
          />
        </div>
      ) : null}
      <div
        ref={boxRef}
        className="stage"
        style={{ height: stageH || 320, cursor: scrollTop === undefined ? "ns-resize" : "default" }}
      >
        {scale ? (
          <div style={{ position: "absolute", left: (boxW - width * scale) / 2, top: 0, width: width * scale, height: stageH }}>
            <iframe
              ref={frameRef}
              key={path}
              src={path}
              title={`Preview of ${path}`}
              width={width}
              height={height}
              style={{ transform: `scale(${scale})` }}
              tabIndex={-1}
            />
            <canvas ref={canvasRef} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

type Stop = [number, number, number, number, number];

/** One-hue ramps, transparent at nothing: warm for the pointer, blue for gaze. */
const RAMPS: Record<"pointer" | "gaze", Stop[]> = {
  pointer: [
    [0, 255, 214, 170, 0],
    [0.2, 252, 186, 135, 0.45],
    [0.5, 235, 104, 52, 0.65],
    [1, 128, 38, 6, 0.85],
  ],
  gaze: [
    [0, 205, 226, 251, 0],
    [0.2, 158, 197, 244, 0.45],
    [0.5, 42, 120, 214, 0.65],
    [1, 13, 54, 107, 0.85],
  ],
};

function lutOf(stops: Stop[]) {
  const lut = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    const k = stops.findIndex(([at]) => at >= t);
    const [a0, r0, g0, b0, o0] = stops[Math.max(0, k - 1)];
    const [a1, r1, g1, b1, o1] = stops[Math.max(0, k)];
    const f = a1 === a0 ? 0 : (t - a0) / (a1 - a0);
    lut[i * 4] = r0 + (r1 - r0) * f;
    lut[i * 4 + 1] = g0 + (g1 - g0) * f;
    lut[i * 4 + 2] = b0 + (b1 - b0) * f;
    lut[i * 4 + 3] = (o0 + (o1 - o0) * f) * 255;
  }
  return lut;
}

const LUTS = { pointer: lutOf(RAMPS.pointer), gaze: lutOf(RAMPS.gaze) };

/**
 * Point density over the part of the page in view: each sample is a soft dot
 * of alpha, summed, then coloured through the ramp.
 */
export function drawHeat(
  ctx: CanvasRenderingContext2D,
  view: View,
  points: [number, number][],
  ramp: keyof typeof LUTS = "pointer",
  radiusPx = 28,
) {
  const HEAT_LUT = LUTS[ramp];
  const { scrollY, scale, width, height } = view;
  const canvas = ctx.canvas;
  const off = document.createElement("canvas");
  off.width = canvas.width;
  off.height = canvas.height;
  const o = off.getContext("2d");
  if (!o) return;
  const k = canvas.width / (width * scale);
  const radius = radiusPx * scale * k;
  const inView = points.filter(([, y]) => y >= scrollY - radiusPx && y <= scrollY + height + radiusPx);
  if (!inView.length) return;
  // Light dots that stack, then scaled so the hottest spot is the darkest
  // step of the ramp: the map reads as relative attention, the way
  // eye-tracking heatmaps do, however many samples there are.
  const alpha = 0.03;
  for (const [x, y] of inView) {
    const cx = x * width * scale * k;
    const cy = (y - scrollY) * scale * k;
    const g = o.createRadialGradient(cx, cy, 0, cx, cy, radius);
    g.addColorStop(0, `rgba(0,0,0,${alpha})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    o.fillStyle = g;
    o.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }
  const img = o.getImageData(0, 0, off.width, off.height);
  const px = img.data;
  // The peak is estimated over the whole page, not just the part in view,
  // so a lightly looked-at stretch doesn't turn hot when it's alone on screen.
  const bins = new Map<string, number>();
  let densest = 0;
  for (const [x, y] of points) {
    const key = `${Math.floor((x * width) / radiusPx)}:${Math.floor(y / radiusPx)}`;
    const n = (bins.get(key) ?? 0) + 1;
    bins.set(key, n);
    if (n > densest) densest = n;
  }
  let visiblePeak = 0;
  for (let i = 3; i < px.length; i += 4) if (px[i] > visiblePeak) visiblePeak = px[i];
  if (!visiblePeak) return;
  const peak = Math.max(visiblePeak, Math.min(255, densest * alpha * 255 * 0.6));
  for (let i = 0; i < px.length; i += 4) {
    const a = Math.round((px[i + 3] / peak) * 255);
    if (!a) continue;
    px[i] = HEAT_LUT[a * 4];
    px[i + 1] = HEAT_LUT[a * 4 + 1];
    px[i + 2] = HEAT_LUT[a * 4 + 2];
    px[i + 3] = HEAT_LUT[a * 4 + 3];
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.putImageData(img, 0, 0);
  ctx.restore();
}

/** A filled dot with a ring of the surface around it. */
export function drawDot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(x, y, r + 2, 0, Math.PI * 2);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
