"use client";

import { useEffect, useRef } from "react";

/** How long a stretch of the stroke lasts before it has drawn back to nothing. */
const LIFE_MS = 900;
/** The brush at its widest, where the cursor is. */
const WIDTH = 44;
/** Along the stroke the colour runs through these, one every this many pixels travelled. */
const COLORS = ["#321ae0", "#8f8cf2", "#e08ae8", "#8fd6f2"];
const COLOR_EVERY = 320;
/** How strongly the grain shows through the pigment. */
const GRAIN = 0.22;

type Point = { x: number; y: number; t: number; d: number };

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const PALETTE = COLORS.map(rgb);

/** The colour `d` pixels along the stroke, blended between the palette's stops. */
function colorAt(d: number) {
  const at = (d / COLOR_EVERY) % PALETTE.length;
  const i = Math.floor(at);
  const k = at - i;
  const a = PALETTE[i];
  const b = PALETTE[(i + 1) % PALETTE.length];
  const c = a.map((v, n) => Math.round(v + (b[n] - v) * k));
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
}

/** A small tile of grey noise, repeated over the paint for its grain. */
function grainTile() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const ctx = tile.getContext("2d");
  if (!ctx) return null;
  const image = ctx.createImageData(128, 128);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = Math.random() * 255;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return tile;
}

/**
 * An ink brush that paints behind the cursor, after React Bits Pro's Pigment
 * Trail: a thick, round-ended stroke whose colour runs through the site's
 * palette as it goes, grained like pigment on paper, drawing back from its
 * tail until it is gone a moment after the cursor stops.
 *
 * The stroke is opaque and fades by thinning rather than by alpha, so where
 * it crosses itself it doesn't blot. Mouse and pen only; nothing under
 * reduced motion. It fills whatever positioned box it is put in.
 */
export function PigmentTrail({ className = "" }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const tile = grainTile();
    const grain = tile ? ctx.createPattern(tile, "repeat") : null;
    let points: Point[] = [];
    let frame = 0;
    let travelled = 0;

    const fit = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = (now: number) => {
      frame = 0;
      points = points.filter((p) => now - p.t < LIFE_MS);
      const { width, height } = canvas.getBoundingClientRect();
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);
      if (points.length === 0) return;

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        // Thinning from the cursor back along the stroke, eased so the tail
        // draws in quickly and the head holds its body.
        const life = 1 - (now - b.t) / LIFE_MS;
        ctx.lineWidth = WIDTH * Math.sqrt(Math.max(life, 0));
        ctx.strokeStyle = colorAt(b.d);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // The grain, laid only where there is pigment.
      if (grain) {
        ctx.globalCompositeOperation = "source-atop";
        ctx.globalAlpha = GRAIN;
        ctx.fillStyle = grain;
        ctx.fillRect(0, 0, width, height);
      }

      frame = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;
      const last = points[points.length - 1];
      if (last) travelled += Math.hypot(x - last.x, y - last.y);
      points.push({ x, y, t: performance.now(), d: travelled });
      if (!frame) frame = requestAnimationFrame(draw);
    };

    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", fit);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden className={`pointer-events-none ${className}`} />;
}
