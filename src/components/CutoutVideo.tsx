"use client";

import { type CSSProperties, useEffect, useRef } from "react";

/**
 * A looping clip of Hyydesi cut out of its ground, so it stands on the page
 * itself: turning on the spot on /info, idling in Home's hero.
 *
 * A clip with a see-through ground needs a different file per browser, and
 * neither can stand in for the other: Safari draws the ground of an HEVC clip
 * but not of a WebM, and Chrome and Firefox the other way round, painting the
 * one they can't read black. A `<source>` list would let a browser that merely
 * plays both codecs pick the wrong one, so the file is chosen here instead.
 * Until it is in, the poster — the first frame — stands in.
 *
 * With reduced motion asked for it stays on the poster, and so it does if
 * the file fails to load.
 */
/**
 * Which of a cut-out clip's two files this browser can draw the ground of:
 * the HEVC one on Safari, on a Mac or an iPhone (every browser on iOS is
 * Safari underneath), the WebM one everywhere else.
 */
export function cutoutSource(webm: string, hevc: string) {
  const ua = navigator.userAgent;
  const safari =
    /iP(hone|ad|od)/.test(ua) || (/Safari\//.test(ua) && !/Chrom(e|ium)|Edg\/|Firefox/.test(ua));
  return safari ? hevc : webm;
}

export function CutoutVideo({
  webm,
  hevc,
  poster,
  className,
  style,
}: {
  webm: string;
  hevc: string;
  poster: string;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A file this browser can't read is taken off again, so the poster
    // stays rather than an empty box: he is never simply missing.
    const giveUp = () => {
      video.removeAttribute("src");
      video.load();
    };
    video.addEventListener("error", giveUp, { once: true });
    video.src = cutoutSource(webm, hevc);
    video.play().catch(() => {});
    return () => video.removeEventListener("error", giveUp);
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
      style={style}
    />
  );
}
