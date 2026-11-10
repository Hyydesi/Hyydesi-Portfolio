"use client";

import { useEffect, useRef } from "react";

/**
 * Hyydesi turning on the spot, on a see-through ground: a loop cut out of a
 * turnaround clip, one full turn.
 *
 * A clip with a see-through ground needs a different file per browser, and
 * neither can stand in for the other: Safari draws the ground of an HEVC clip
 * but not of a WebM, and Chrome and Firefox the other way round, painting the
 * one they can't read black. A `<source>` list would let a browser that merely
 * plays both codecs pick the wrong one, so the file is chosen here instead.
 * Until it is in, the poster — the first frame — stands in.
 *
 * With reduced motion asked for it stays on the poster.
 */
export function TurningFigure({
  webm,
  hevc,
  poster,
  className,
}: {
  webm: string;
  hevc: string;
  poster: string;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Safari, on a Mac or an iPhone; every browser on iOS is Safari underneath.
    const ua = navigator.userAgent;
    const safari =
      /iP(hone|ad|od)/.test(ua) || (/Safari\//.test(ua) && !/Chrom(e|ium)|Edg\/|Firefox/.test(ua));
    video.src = safari ? hevc : webm;
    video.play().catch(() => {});
  }, [webm, hevc]);

  return (
    <video
      ref={ref}
      poster={poster}
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
      className={className}
    />
  );
}
