"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { preconnect } from "react-dom";
import { type MotionFilm, motionFilms, motionYears } from "@/data/motion";
import { RevealBlock } from "./Reveal";
import { FilterGroup, WorkShell } from "./WorkShell";
import { useInView } from "./useInView";
import { useIntroSettled } from "./useIntroSettled";

/**
 * /work/motion-design — the films (Figma 231:25535), in the same frame as the
 * case studies and the logos, with a rail of years and two films to a row
 * (one on a phone).
 * This page alone lets the service row scroll away rather than pinning it, by
 * request — the films are big enough that a bar over them just gets in the way.
 */
export function MotionBrowser() {
  // The player, its scripts and the video itself each come from a host of
  // Vimeo's; the handshakes with them go out with the page instead of one
  // after another once the player is asked for.
  for (const host of VIMEO_HOSTS) preconnect(host, { crossOrigin: "anonymous" });
  const [year, setYear] = useState(motionYears[0]);
  const settled = useIntroSettled();

  const visible = useMemo(
    () => motionFilms.filter((film) => year === "all" || film.year === year),
    [year],
  );

  return (
    <WorkShell
      service="Motion design"
      count={visible.length}
      intro={settled}
      pinServices={false}
      rail={<FilterGroup label="year" options={motionYears} value={year} onChange={setYear} />}
    >
      {visible.length === 0 ? (
        <p className="py-24 font-mono text-[14px] tracking-[0.28px] text-grey uppercase">
          Nothing under those filters yet.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-16 md:grid-cols-2">
          {visible.map((film) => (
            <Film key={film.slug} film={film} />
          ))}
        </div>
      )}
    </WorkShell>
  );
}

/**
 * One film: the player, then its title on the left and its year on the
 * right, 20px under it (231:25654).
 *
 * The player is Vimeo's background mode — autoplaying, muted, looping, with
 * none of its own chrome — because it is a preview, not the place to watch.
 * It takes no pointer events; the link laid over it catches the click and
 * opens the film on Vimeo in a new tab.
 *
 * The player isn't loaded until the film is nearly in view — a screen's height
 * ahead, so it is already warming up as it arrives — and after that it keeps
 * looping whether or not it is on screen. Until it is actually playing, the
 * film's own still from Vimeo stands in its place rather than a black box,
 * and the player fades in over it once it is.
 */
function Film({ film }: { film: MotionFilm }) {
  const [ref, inView] = useInView<HTMLElement>("100% 0px 100% 0px");
  const frameRef = useRef<HTMLIFrameElement>(null);
  const playing = useVimeoSharpest(frameRef, inView);
  const page = `https://vimeo.com/${film.vimeoId}`;
  const embed = `https://player.vimeo.com/video/${film.vimeoId}?background=1&autoplay=1&muted=1&loop=1&badge=0&autopause=0`;

  return (
    <article ref={ref} className="flex flex-col gap-5">
      <RevealBlock className="relative aspect-video w-full overflow-hidden rounded-[8px] bg-ink">
        <Image
          src={film.poster}
          alt=""
          fill
          priority
          sizes="(min-width: 768px) 50vw, 100vw"
          className="object-cover"
        />
        {inView ? (
          <iframe
            ref={frameRef}
            src={embed}
            title={film.title}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
            className="pointer-events-none absolute inset-0 size-full border-0 transition-opacity duration-500"
            style={{ opacity: playing ? 1 : 0 }}
          />
        ) : null}
        <a
          href={page}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Watch ${film.title} on Vimeo`}
          className="absolute inset-0"
        />
      </RevealBlock>

      <p className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 font-display text-[16px] leading-normal tracking-[0.32px] text-strong sm:text-[18px]">
        <span>{film.title}</span>
        <span className="text-grey">{film.year}</span>
      </p>
    </article>
  );
}

const VIMEO_ORIGIN = "https://player.vimeo.com";
const VIMEO_HOSTS = [
  VIMEO_ORIGIN,
  "https://f.vimeocdn.com",
  "https://i.vimeocdn.com",
  "https://vod-adaptive-ak.vimeocdn.com",
];
/** Vimeo's renditions by name, and how many rows of pixels each one has. */
const QUALITIES: [string, number][] = [
  ["2160p", 2160],
  ["4K", 2160],
  ["1440p", 1440],
  ["2K", 1440],
  ["1080p", 1080],
  ["720p", 720],
  ["540p", 540],
  ["360p", 360],
];

/**
 * The smallest rendition with at least as many rows as the player shows on
 * this screen, or the film's largest if none has. A 2500px window shows each
 * film over 1100 wide, 2200 device pixels on a retina screen, which 1080p
 * can't fill — but a 13" laptop's 600 is well served by 1080p, which starts
 * sooner than 1440p would.
 */
function pickQuality(available: unknown, rows: number) {
  if (!Array.isArray(available)) return null;
  const ids = new Set(available.map((q: { id?: string }) => q?.id));
  const offered = QUALITIES.filter(([id]) => ids.has(id));
  if (!offered.length) return null;
  const enough = offered.filter(([, height]) => height >= rows * 0.9);
  return (enough.length ? enough[enough.length - 1] : offered[0])[0];
}

/**
 * Holds a Vimeo embed at the rendition its size on screen calls for, through
 * the player's postMessage API — the same messages Vimeo's player.js sends,
 * without loading the script for them — and says when it is playing.
 *
 * Background mode streams adaptively and ignores a `quality` in the embed
 * URL, starting low on a cold connection and climbing slowly, so the player
 * is asked directly. The ask waits until the film is already moving: asked
 * any earlier, as soon as the renditions are in, the player threw away what
 * it had and buffered the big one from the start, and the still stood there
 * for four seconds more. Shown first and sharpened after, it is on screen as
 * soon as Vimeo can play anything.
 */
function useVimeoSharpest(
  frameRef: React.RefObject<HTMLIFrameElement | null>,
  mounted: boolean,
) {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    if (!mounted || !frame) return;

    const send = (method: string, value?: string) =>
      frame.contentWindow?.postMessage(JSON.stringify({ method, value }), VIMEO_ORIGIN);

    let shown = false;
    let failed = false;
    const show = () => {
      if (shown || failed) return;
      shown = true;
      setPlaying(true);
      send("removeEventListener", "timeupdate");
      // Now that it is playing, the rendition its size calls for.
      send("getQualities");
    };
    // If the player never says, it is shown anyway after a while — unless it
    // has said it can't play, when the still is better than its error page.
    const fallback = window.setTimeout(show, 8000);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== VIMEO_ORIGIN || event.source !== frame.contentWindow) return;
      const data = typeof event.data === "string" ? safeParse(event.data) : event.data;
      if (data?.event === "ready") {
        send("addEventListener", "timeupdate");
        send("addEventListener", "error");
      }
      // Time moving is a frame on screen, not just a play called for. The
      // player answers a "timeupdate" listener with its old name for it,
      // "playProgress"; waiting on the new name alone left every film behind
      // its still until the fallback.
      if (data?.event === "playProgress" || data?.event === "timeupdate") show();
      if (data?.event === "error") failed = true;
      if (data?.method === "getQualities") {
        const rows = frame.offsetHeight * Math.min(window.devicePixelRatio || 1, 2);
        const best = pickQuality(data.value, rows);
        if (best) send("setQuality", best);
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.clearTimeout(fallback);
      window.removeEventListener("message", onMessage);
    };
  }, [frameRef, mounted]);

  return playing;
}

function safeParse(text: string): { event?: string; method?: string; value?: unknown } | null {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
