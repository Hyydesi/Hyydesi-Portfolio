"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type MotionFilm, motionFilms, motionYears } from "@/data/motion";
import { RevealBlock } from "./Reveal";
import { FilterGroup, WorkShell } from "./WorkShell";
import { useInView } from "./useInView";
import { useIntroSettled } from "./useIntroSettled";

/**
 * /work/motion-design — the films (Figma 231:25535), in the same frame as the
 * case studies and the logos, with a rail of years and one film to a row.
 * This page alone lets the service row scroll away rather than pinning it, by
 * request — the films are big enough that a bar over them just gets in the way.
 */
export function MotionBrowser() {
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
        <div className="mt-5 flex flex-col gap-[100px]">
          {visible.map((film) => (
            <Film key={film.slug} film={film} />
          ))}
        </div>
      )}
    </WorkShell>
  );
}

/**
 * One film: the player, then its title and year on the left and the link on
 * the right, 20px under it (231:25654).
 *
 * The player is Vimeo's background mode — autoplaying, muted, looping, with
 * none of its own chrome — because it is a preview, not the place to watch.
 * It takes no pointer events; the link laid over it catches the click and
 * opens the film on Vimeo in a new tab, as "Watch video" does.
 *
 * The player isn't loaded until the film scrolls into view, so each one starts
 * from its first frame as it arrives rather than having played unseen below
 * the fold; after that it keeps looping whether or not it is on screen.
 */
function Film({ film }: { film: MotionFilm }) {
  const [ref, inView] = useInView<HTMLElement>();
  const frameRef = useRef<HTMLIFrameElement>(null);
  useVimeoSharpest(frameRef, inView);
  const page = `https://vimeo.com/${film.vimeoId}`;
  const embed = `https://player.vimeo.com/video/${film.vimeoId}?background=1&autoplay=1&muted=1&loop=1&badge=0&autopause=0`;

  return (
    <article ref={ref} className="flex flex-col gap-5">
      <RevealBlock className="relative aspect-video w-full overflow-hidden bg-ink">
        {inView ? (
          <iframe
            ref={frameRef}
            src={embed}
            title={film.title}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            referrerPolicy="strict-origin-when-cross-origin"
            className="pointer-events-none absolute inset-0 size-full border-0"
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

      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 font-display text-[20px] leading-normal tracking-[0.48px] sm:text-[24px] lg:whitespace-nowrap">
        <p className="flex flex-wrap items-center gap-x-8 text-strong">
          <span>{film.title}</span>
          <span>{film.year}</span>
        </p>
        <a
          href={page}
          target="_blank"
          rel="noopener noreferrer"
          className="whitespace-nowrap text-navy underline decoration-from-font underline-offset-auto transition-opacity hover:opacity-70"
        >
          Watch video
        </a>
      </div>
    </article>
  );
}

const VIMEO_ORIGIN = "https://player.vimeo.com";
/** Sharpest first; "auto" is what the player would do left to itself. */
const QUALITIES = ["1440p", "1080p", "720p"];

function pickQuality(available: unknown) {
  if (!Array.isArray(available)) return null;
  const ids = available.map((q: { id?: string }) => q?.id);
  return QUALITIES.find((q) => ids.includes(q)) ?? null;
}

/**
 * Holds a Vimeo embed at its sharpest rendition — 2K where the film has one,
 * else the best below it — through the player's postMessage API, the same
 * messages Vimeo's player.js sends, without loading the script for them.
 *
 * Background mode streams adaptively and ignores a `quality` in the embed
 * URL, starting low on a cold connection, so the player is asked directly.
 * Its full list of renditions isn't in until the video has loaded, so the ask
 * waits for that.
 */
function useVimeoSharpest(
  frameRef: React.RefObject<HTMLIFrameElement | null>,
  mounted: boolean,
) {
  useEffect(() => {
    const frame = frameRef.current;
    if (!mounted || !frame) return;

    const send = (method: string, value?: string) =>
      frame.contentWindow?.postMessage(JSON.stringify({ method, value }), VIMEO_ORIGIN);

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== VIMEO_ORIGIN || event.source !== frame.contentWindow) return;
      const data = typeof event.data === "string" ? safeParse(event.data) : event.data;
      if (data?.event === "ready") send("addEventListener", "loaded");
      if (data?.event === "loaded") send("getQualities");
      if (data?.method === "getQualities") {
        const best = pickQuality(data.value);
        if (best) send("setQuality", best);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frameRef, mounted]);
}

function safeParse(text: string): { event?: string; method?: string; value?: unknown } | null {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
