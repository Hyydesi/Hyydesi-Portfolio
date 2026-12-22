"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { PHONE } from "@/components/stage";

/**
 * A silent clip that loops while it is on screen and rests on its poster
 * otherwise. It plays once any of it is in the window and pauses as it
 * leaves, so only what's being looked at spends anything.
 *
 * Its file is only attached when the clip comes within a screen of the window
 * (half a screen either side, for a row that slides sideways), so a long page
 * doesn't pull every recording on arrival, and it is taken off again once the
 * clip has gone further away than that. A browser goes on filling a paused
 * clip's buffer, so without that the clips already scrolled past keep the
 * connection busy, and the one coming into view sits waiting on its first
 * frame behind them — measured on Home's services over 4G, where the last two
 * cards stood still until the row had gone. Brought back, a clip picks up
 * where it was left. With reduced motion asked for, or data being saved, it
 * stays on the poster.
 */
/** Below this a phone is assumed, and a clip's `small` cut is enough. */
/** How much of a clip told from its first frame has to be in view before it starts. */
const FROM_THE_TOP = 0.3;

/**
 * Whether the reader has asked their browser to save data, or is on a 2G
 * line: then a clip stays on its poster, as with reduced motion. (Chrome and
 * Android report this; elsewhere it is simply never true.)
 */
function savingData() {
  const connection = (navigator as Navigator & {
    connection?: { saveData?: boolean; effectiveType?: string };
  }).connection;
  return !!connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? "");
}

export function LoopVideo({
  src,
  small,
  poster,
  className,
  style,
  fromTheTop = false,
  active,
}: {
  src: string;
  /** A smaller cut for phones, where the frame is a third the width. */
  small?: string;
  /** Without one, the box shows through until the first frame is in. */
  poster?: string;
  className?: string;
  style?: CSSProperties;
  /**
   * For a clip that tells something from its first frame: it holds on the
   * poster until a third of it is on screen, and each time it comes back into
   * view it plays from the start again rather than picking up where it left.
   */
  fromTheTop?: boolean;
  /**
   * Plays while true and pauses while false, in place of watching the window.
   * For a clip whose box is opened by an animated mask (Home's services
   * frame): the browser can miss a mask drawn off its main thread, so a clip
   * that rose into view could go on waiting to be seen.
   */
  active?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (savingData()) return;

    if (active !== undefined) {
      if (!active) {
        video.pause();
        return;
      }
      if (!video.getAttribute("src")) {
        video.src = small && window.matchMedia(PHONE).matches ? small : src;
        video.preload = "auto";
      }
      let live = true;
      video.play().catch(() => {
        // Refused before it had data, say: try again once it can play.
        video.addEventListener("canplay", () => live && video.play().catch(() => {}), { once: true });
      });
      return () => {
        live = false;
      };
    }

    // Where it was when its file was taken off, to carry on from.
    let resumeAt = 0;
    const attach = () => {
      if (video.getAttribute("src")) return;
      video.src = small && window.matchMedia(PHONE).matches ? small : src;
      video.preload = "auto";
      if (resumeAt && !fromTheTop) {
        const at = resumeAt;
        video.addEventListener("loadedmetadata", () => (video.currentTime = at % (video.duration || at + 1)), {
          once: true,
        });
      }
    };
    const release = () => {
      if (!video.getAttribute("src")) return;
      resumeAt = video.currentTime;
      video.pause();
      // Emptying it and loading nothing is what stops the download; the
      // poster shows again in its place.
      video.removeAttribute("src");
      video.load();
    };

    const near = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? attach() : release()), {
      rootMargin: "100% 50%",
    });
    // Playing since it last came into view.
    let running = false;
    // A play() refused (the browser saving power, say) or cut short isn't
    // worth reporting, but it is worth trying again: once the clip has data
    // to play, and failing that the next time it comes into view.
    let retried = false;
    const play = () => {
      video.play().catch(() => {
        if (!running || retried) {
          running = false;
          return;
        }
        retried = true;
        video.addEventListener(
          "canplay",
          () => {
            if (running) video.play().catch(() => (running = false));
          },
          { once: true },
        );
      });
    };
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (!entry.isIntersecting) {
          video.pause();
          running = false;
          retried = false;
          return;
        }
        if (running || (fromTheTop && entry.intersectionRatio < FROM_THE_TOP)) return;
        running = true;
        attach();
        if (fromTheTop) video.currentTime = 0;
        play();
      },
      { threshold: fromTheTop ? [0, FROM_THE_TOP] : 0 },
    );
    near.observe(video);
    seen.observe(video);
    return () => {
      near.disconnect();
      seen.disconnect();
    };
  }, [src, small, fromTheTop, active]);

  return (
    <video
      ref={ref}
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
