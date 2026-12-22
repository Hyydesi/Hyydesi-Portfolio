import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { LoopVideo } from "./LoopVideo";

/**
 * The pieces a case study below a project's write-up is built from, sized in
 * Figma's own pixels on its 1440 frame and set in `cqw` of the page, so the
 * 2560 frame — which is the same page drawn 16/9 the size — falls out of the
 * same numbers.
 *
 * Where the 2560 frame sets a face smaller than that scale would (it keeps
 * the long reads from swelling), `fluid` draws a straight line between the two
 * sizes instead.
 */

/** A length on the 1440 frame, as a share of the page's width. */
export const u = (px: number) => `${+(px / 14.4).toFixed(4)}cqw`;

/**
 * `a` on the 1440 frame and `b` on the 2560, on the line through both above
 * 1440 — and below it, scaling with the page like everything else, so it
 * keeps its place in a picture as the window narrows.
 */
export const fluid = (a: number, b: number) => {
  const line = `calc(${a}px + ${+(b - a).toFixed(3)} * (100cqw - 1440px) / 1120)`;
  return `${b < (a * 16) / 9 ? "min" : "max"}(${u(a)}, ${line})`;
};

/**
 * Never below `min` pixels, so the type stays readable on a phone; on a tablet,
 * read from further off, the floor is a quarter higher (`--floor`, globals.css).
 */
export const atLeast = (size: string, min: number) => `max(${size}, calc(${min}px * var(--floor, 1)))`;

/** x, y, width, height in a frame's own Figma pixels. */
export type Box = readonly [number, number, number, number];

/** Where a box sits in a frame of `w` × `h`, as percentages, so it scales with it. */
export function place([x, y, w, h]: Box, frameW: number, frameH: number): CSSProperties {
  return {
    position: "absolute",
    left: `${+((x / frameW) * 100).toFixed(4)}%`,
    top: `${+((y / frameH) * 100).toFixed(4)}%`,
    width: `${+((w / frameW) * 100).toFixed(4)}%`,
    height: `${+((h / frameH) * 100).toFixed(4)}%`,
  };
}

/** How wide a picture `w` Figma pixels across is drawn, for `sizes`. */
const vw = (w: number) => `${Math.ceil((w / 1440) * 100)}vw`;

/**
 * A picture flattened out of the file at twice its size, in the flow at its
 * Figma width and keeping its proportions.
 */
export function Plate({
  src,
  w,
  h,
  alt = "",
  className = "",
  style,
}: {
  src: string;
  w: number;
  h: number;
  alt?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`relative shrink-0 ${className}`}
      style={{ width: u(w), aspectRatio: `${w} / ${h}`, ...style }}
    >
      <Image src={src} alt={alt} fill sizes={vw(w)} quality={90} className="object-cover" />
    </div>
  );
}

/**
 * A frame other pieces are laid into by their Figma boxes: a flattened
 * picture underneath, then whatever moves on top of it.
 */
export function Stage({
  w,
  h,
  className = "",
  style,
  children,
}: {
  w: number;
  h: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative mx-auto shrink-0 ${className}`}
      style={{ width: u(w), aspectRatio: `${w} / ${h}`, ...style }}
    >
      {children}
    </div>
  );
}

/** A flattened picture laid into a stage at its box. */
export function Layer({
  src,
  box,
  frame,
  alt = "",
}: {
  src: string;
  box: Box;
  frame: readonly [number, number];
  alt?: string;
}) {
  return (
    <div style={place(box, frame[0], frame[1])}>
      <Image src={src} alt={alt} fill sizes={vw(box[2])} quality={90} />
    </div>
  );
}

/**
 * A recording laid into a stage: cut to its box and rounded like the layer it
 * fills in Figma, covering it the way an image fill does, with whatever the
 * file draws on top of it (`over`, a picture of just those layers) above it.
 *
 * `media` is the recording's own box where it runs past the one it's cut to.
 */
export function Clip({
  src,
  small,
  poster,
  box,
  frame,
  media,
  radius = 0,
  over,
  className = "",
}: {
  src: string;
  /** A smaller cut for phones (see LoopVideo). */
  small?: string;
  poster: string;
  box: Box;
  frame: readonly [number, number];
  media?: Box;
  radius?: number;
  over?: string;
  className?: string;
}) {
  const [, , w, h] = box;
  const inner: Box = media ? [media[0] - box[0], media[1] - box[1], media[2], media[3]] : [0, 0, w, h];
  return (
    <div
      className={`overflow-hidden ${className}`}
      style={{ ...place(box, frame[0], frame[1]), borderRadius: u(radius) }}
    >
      {/* `max-w-none`: preflight caps a video at its box's width, and this
          one is often wider than the box it's cut to. */}
      <LoopVideo
        src={src}
        small={small}
        poster={poster}
        className="max-w-none object-cover"
        style={place(inner, w, h)}
      />
      {over ? <Image src={over} alt="" fill sizes={vw(w)} quality={90} className="pointer-events-none" /> : null}
    </div>
  );
}

/** An animated picture (a GIF or an animated WebP) laid into a stage, on the colour of its cell. */
export function Motion({
  src,
  box,
  frame,
  bg,
}: {
  src: string;
  box: Box;
  frame: readonly [number, number];
  bg?: string;
}) {
  return (
    <div style={{ ...place(box, frame[0], frame[1]), background: bg }}>
      {/* Served as is: the optimiser would flatten the animation to its first frame. */}
      <Image src={src} alt="" fill unoptimized loading="lazy" className="object-contain" />
    </div>
  );
}
