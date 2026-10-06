"use client";

import { type CSSProperties, useEffect, useRef } from "react";

/**
 * A silent clip that loops while it is on screen and rests on its poster
 * otherwise. Nothing is fetched until the clip is a screen away, so a long
 * case study doesn't pull every recording on arrival; it plays once any of it
 * is in the window and pauses as it leaves, so only what's being looked at
 * spends anything. With reduced motion asked for it stays on the poster.
 */
export function LoopVideo({
  src,
  poster,
  className,
  style,
}: {
  src: string;
  /** Without one, the box shows through until the first frame is in. */
  poster?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // A screen ahead: start buffering so it's ready by the time it shows.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        video.preload = "auto";
        near.disconnect();
      },
      { rootMargin: "100% 0px" },
    );
    const seen = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        // A play() cut short by a pause, or refused, isn't worth reporting.
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
    near.observe(video);
    seen.observe(video);
    return () => {
      near.disconnect();
      seen.disconnect();
    };
  }, []);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      aria-hidden
      className={className}
      style={style}
    />
  );
}
