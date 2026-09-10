"use client";

import { useEffect, useRef, useState } from "react";

/** Inter's usable weight axis — the hard limits nothing may pass. */
const MIN_WEIGHT = 200;
const MAX_WEIGHT = 900;
/**
 * How far the crest swings either side of the anchor weight.
 *
 * Bounded by whichever end of Inter's axis the crest reaches first, and the
 * balancing offset eats into that: Inter's width does not grow evenly along
 * the axis (about 14.6px per 100 units at either end of the line's total, but
 * only 11.0px through the 400-700 middle), so as the crest travels it keeps
 * crossing that kink and the offset swings +/-0.75 * WAVE_AMP to keep the sum
 * right. Peak weight lands near ANCHOR_WEIGHT + 1.86 * WAVE_AMP, and anything
 * past 900 does not swing wider — it flattens against the ceiling and stops
 * moving, which is what "not moving" looks like.
 *
 * Swept over a full period against the measured table: 180 reaches 253-882
 * without touching either limit.
 */
const WAVE_AMP = 180;
/**
 * The weight whose width the line keeps, and the weight the crest is centred
 * on. Deliberately below the Bold the design draws: what the design asks for
 * is a width that never changes, not a width equal to Bold's. Anchoring at
 * Bold pins the balanced weights to an average of 700, and with the axis
 * ending at 900 that leaves only 200 units of headroom above while some 500
 * go unused below — the crest then has nowhere to swing. Anchoring at 550
 * centres it in the axis and roughly doubles the contrast between neighbours
 * for the same fixed width. The line sets 1.2% narrower than it would at Bold,
 * which the type size in `HeroSection` puts back.
 */
const ANCHOR_WEIGHT = 550;
/** Seconds for the wave to travel the whole line. */
const PERIOD = 4;
/**
 * How many characters one crest spans. Short enough that neighbours differ
 * clearly — a crest spread over the whole line changes every letter almost
 * equally, which reads as nothing happening at all. Deliberately not a whole
 * number: at exactly 4 the pattern repeats every four letters and the line
 * looks stamped rather than moving.
 */
const WAVELENGTH = 4.5;

const STEPS = [200, 300, 400, 500, 600, 700, 800, 900];

/**
 * The hero wordmark, breathing along Inter's weight axis.
 *
 * A crest travels across the line, so at any moment some characters are heavy
 * and others light. Inter is 7.5% wider at 900 than at 200, so left alone that
 * would pump the line's width; instead the whole wave is nudged up or down by
 * a single offset each frame, chosen so the widths still add up to what the
 * line measures at the design weight. The letterforms are never scaled or
 * distorted — only their weights change, and they change by whatever it takes
 * to keep the sum fixed.
 *
 * Every character is measured at each step of the axis once on mount, since
 * how much a glyph grows with weight depends on the glyph: `M` gains far more
 * than `I`, and a correction computed from an average would drift.
 */
export function Wordmark({
  text,
  className = "",
  style,
}: {
  text: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const chars = [...text];
  const ref = useRef<HTMLParagraphElement>(null);
  const [weights, setWeights] = useState<number[]>(() => chars.map(() => ANCHOR_WEIGHT));

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let cancelled = false;

    const start = async () => {
      // Wait for Inter itself — measuring against the fallback would bake in
      // the wrong numbers and the line would jump once the real face arrived.
      if (document.fonts) await document.fonts.ready;
      if (cancelled || !ref.current) return;

      const table = measure(ref.current, chars);
      if (!table) return;
      const target = chars.reduce((sum, _, i) => sum + widthAt(table[i], ANCHOR_WEIGHT), 0);

      const t0 = performance.now();
      const tick = (now: number) => {
        const phase = ((now - t0) / 1000 / PERIOD) % 1;
        const raw = crest(phase, chars.length);
        setWeights(balance(raw, table, target));
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    void start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
    // `chars` is derived from `text`, which is the only real input.
  }, [text]);

  return (
    <p ref={ref} aria-label={text} className={className} style={style}>
      {chars.map((ch, i) => (
        <span
          key={i}
          aria-hidden
          style={{ fontVariationSettings: `"wght" ${weights[i].toFixed(1)}` }}
        >
          {ch === " " ? " " : ch}
        </span>
      ))}
    </p>
  );
}

/**
 * The crest across the whole line, in weight units, centred on ANCHOR_WEIGHT.
 *
 * The cosines are de-meaned across the characters before they are scaled.
 * Twelve characters at 4.5 to a crest is 2.67 crests, so they do not cancel:
 * their average swings by ~35 weight units, which reads as the entire wordmark
 * breathing lighter and heavier all at once, on top of the crest that is meant
 * to travel along it. Removing the line's own mean each frame leaves only the
 * travelling part, and holds the balancing offset near zero so no character is
 * driven into the ends of the axis.
 */
function crest(phase: number, count: number) {
  const cos = Array.from({ length: count }, (_, i) =>
    Math.cos(2 * Math.PI * (phase - i / WAVELENGTH)),
  );
  const mean = cos.reduce((sum, c) => sum + c, 0) / count;
  return cos.map((c) => ANCHOR_WEIGHT + WAVE_AMP * (c - mean));
}

/** Width of one character at an arbitrary weight, from its measured steps. */
function widthAt(row: number[], weight: number) {
  const w = Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, weight));
  let i = 0;
  while (i < STEPS.length - 2 && STEPS[i + 1] < w) i += 1;
  const span = STEPS[i + 1] - STEPS[i];
  return row[i] + ((w - STEPS[i]) / span) * (row[i + 1] - row[i]);
}

/**
 * Shifts the whole wave by one offset so the widths add back up to `target`.
 * The sum only grows with the offset, so a bisection finds it exactly; twenty
 * passes over a dozen characters is nothing per frame.
 */
function balance(raw: number[], table: number[][], target: number) {
  const total = (delta: number) =>
    raw.reduce((sum, w, i) => sum + widthAt(table[i], w + delta), 0);

  let lo = -(MAX_WEIGHT - MIN_WEIGHT);
  let hi = MAX_WEIGHT - MIN_WEIGHT;
  if (total(lo) > target) return raw.map((w) => clamp(w + lo));
  if (total(hi) < target) return raw.map((w) => clamp(w + hi));

  for (let n = 0; n < 20; n += 1) {
    const mid = (lo + hi) / 2;
    if (total(mid) < target) lo = mid;
    else hi = mid;
  }
  const delta = (lo + hi) / 2;
  return raw.map((w) => clamp(w + delta));
}

const clamp = (w: number) => Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, w));

/**
 * Per-character advance at every step of the axis. Laid out once in a hidden
 * copy that inherits the real element's type, then read in a single pass.
 */
function measure(host: HTMLElement, chars: string[]): number[][] | null {
  const cs = getComputedStyle(host);
  const probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = [
    "position:absolute",
    "visibility:hidden",
    "pointer-events:none",
    "white-space:pre",
    "left:-99999px",
    "top:0",
    `font-family:${cs.fontFamily}`,
    `font-size:${cs.fontSize}`,
    `font-weight:${cs.fontWeight}`,
    `letter-spacing:${cs.letterSpacing}`,
    `text-transform:${cs.textTransform}`,
  ].join(";");

  const cells: HTMLSpanElement[][] = STEPS.map((step) => {
    const row = document.createElement("div");
    row.style.fontVariationSettings = `"wght" ${step}`;
    const spans = chars.map((ch) => {
      const span = document.createElement("span");
      span.textContent = ch === " " ? " " : ch;
      row.appendChild(span);
      return span;
    });
    probe.appendChild(row);
    return spans;
  });

  document.body.appendChild(probe);
  const table = chars.map((_, i) => cells.map((row) => row[i].getBoundingClientRect().width));
  probe.remove();

  return table.every((row) => row.every((w) => w > 0)) ? table : null;
}
