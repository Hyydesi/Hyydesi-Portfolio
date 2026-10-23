"use client";

import { type CSSProperties, useEffect, useRef } from "react";

/**
 * A silent clip that loops while it is on screen and rests on its poster
 * otherwise. Nothing is fetched until the clip is a screen away, so a long
 * case study doesn't pull every recording on arrival; it plays once any of it
 * is in the window and pauses as it leaves, so only what's being looked at
 * spends anything. With reduced motion asked for it stays on the poster.
 */
/** Below this a phone is assumed, and a clip's `small` cut is enough. */
const PHONE = "(max-width: 767px)";

export function LoopVideo({
  src,
  small,
  poster,
  className,
  style,
  fromTheTop = false,
}: {
  src: string;
  /**
   * A smaller cut for phones, where the frame is a third the width. The full
   * one is listed first, for anything that isn't a phone, so a browser that
   * ignores the query takes the full one rather than a blurry one.
   */
  small?: string;
  /** Without one, the box shows through until the first frame is in. */
  poster?: string;
  className?: string;
  style?: CSSProperties;
  /**
   * For a clip that tells something from its first frame: it holds on the
   * poster until half of it is on screen, and each time it comes back into
   * view it plays from the start again rather than picking up where it left.
   */
  fromTheTop?: boolean;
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
    // Playing since it last came into view.
    let running = false;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (!entry.isIntersecting) {
          video.pause();
          running = false;
          return;
        }
        if (running || (fromTheTop && entry.intersectionRatio < 0.5)) return;
        running = true;
        if (fromTheTop) video.currentTime = 0;
        // A play() cut short by a pause, or refused, isn't worth reporting.
        video.play().catch(() => {});
      },
      { threshold: fromTheTop ? [0, 0.5] : 0 },
    );
    near.observe(video);
    seen.observe(video);
    return () => {
      near.disconnect();
      seen.disconnect();
    };
  }, [fromTheTop]);

  return (
    <video
      ref={ref}
      src={small ? undefined : src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      aria-hidden
      className={className}
      style={style}
    >
      {small ? (
        <>
          <source src={src} type="video/mp4" media={`not all and ${PHONE}`} />
          <source src={small} type="video/mp4" />
        </>
      ) : null}
    </video>
  );
}
