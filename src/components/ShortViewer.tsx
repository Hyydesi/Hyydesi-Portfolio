"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ShortEntry } from "@/data/projects";
import { shortYears } from "@/data/projects";

const SHOT_DURATION = 6000;
const TICK = 60;

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function ShortViewer({ entries }: { entries: ShortEntry[] }) {
  const [entryIndex, setEntryIndex] = useState(0);
  const [shotIndex, setShotIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const entry = entries[entryIndex];
  const shots = entry.shots;

  const swipe = useRef<{ x: number; y: number } | null>(null);
  const goToShot = useCallback((next: number) => {
    setShotIndex(next);
    setElapsed(0);
  }, []);

  const step = useCallback(
    (delta: number) => goToShot((shotIndex + delta + shots.length) % shots.length),
    [goToShot, shotIndex, shots.length],
  );

  // Auto-advance drives the partially-filled progress segment in the design.
  useEffect(() => {
    if (reducedMotion || paused) return;
    const id = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + TICK >= SHOT_DURATION) {
          setShotIndex((current) => (current + 1) % shots.length);
          return 0;
        }
        return prev + TICK;
      });
    }, TICK);
    return () => window.clearInterval(id);
  }, [paused, reducedMotion, shots.length]);

  const progress = reducedMotion ? 1 : elapsed / SHOT_DURATION;

  const activeYearIndex = useMemo(
    () => shortYears.indexOf(entry.year),
    [entry.year],
  );

  return (
    <div
      className="relative min-h-screen pt-[72px] pb-[136px] tab:min-h-[calc(100svh-136px)] tab:pt-[88px] tab:pb-0"
      // A mouse resting on it holds it; a finger, which never leaves, does not.
      onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      {/* Timeline + project meta, pinned to the left gutter. */}
      <aside className="absolute top-[118px] left-6 hidden gap-20 xl:flex">
        <ol className="flex w-[35px] flex-col gap-8 font-mono text-[14px] tracking-[0.28px] uppercase">
          {shortYears.map((year, i) => (
            <li
              key={year}
              className={
                i === activeYearIndex ? "font-bold text-graphite" : "text-grey"
              }
            >
              {year}
            </li>
          ))}
        </ol>

        <div className="flex w-[217px] flex-col gap-14">
          <div className="flex flex-col gap-3">
            <p className="font-mono text-[14px] tracking-[0.28px] text-grey uppercase">
              Project’s name
            </p>
            <p className="font-serif text-[40px] leading-[64px] tracking-[-0.8px] text-navy italic">
              {entry.name}
            </p>
          </div>

          <dl className="flex flex-col gap-5 font-mono text-[14px] tracking-[0.28px] uppercase">
            {(
              [
                ["industry", entry.industry],
                ["year", entry.year],
                ["Client", entry.client],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex flex-col gap-1">
                <dt className="text-grey">{label}</dt>
                <dd className="font-bold text-graphite">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>

      {/* Thumbnail rail on the right gutter. */}
      <aside className="absolute top-[94px] right-6 hidden flex-col gap-[3px] xl:flex">
        {shots.map((shot, i) => (
          <button
            key={shot}
            type="button"
            onClick={() => goToShot(i)}
            aria-label={`Shot ${i + 1}`}
            className={[
              "relative size-12 shrink-0 overflow-hidden rounded-xl bg-white transition-opacity",
              i === shotIndex ? "opacity-100" : "opacity-50 hover:opacity-80",
            ].join(" ")}
          >
            <Image src={shot} alt="" fill sizes="48px" className="object-cover" />
          </button>
        ))}
      </aside>

      <div className="relative mx-auto w-full max-w-[662px] px-6 tab:max-w-none xl:px-0">
        <div className="flex items-center justify-between pt-[19px]">
          <div className="flex items-center gap-3">
            <span className="relative size-12 shrink-0">
              <Image src={entry.avatar} alt="" fill sizes="48px" />
            </span>
            <span className="flex flex-col gap-1">
              <span className="font-serif text-[16px] font-medium tracking-[-0.32px] text-graphite">
                {entry.name}
              </span>
              <span className="font-mono text-[14px] tracking-[0.28px] text-grey uppercase">
                {entry.year}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-10 font-mono text-[16px] font-bold tracking-[0.32px] uppercase">
            <button
              type="button"
              onClick={() => step(-1)}
              className="tap text-grey hover:text-graphite"
            >
              pre
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              className="tap text-graphite hover:text-navy"
            >
              Next
            </button>
          </div>
        </div>

        <div className="mt-[13px] flex items-center gap-1.5">
          {shots.map((shot, i) => (
            <span
              key={shot}
              className="relative h-1 min-w-px flex-1 overflow-hidden rounded-full bg-[#d9d9d9]"
            >
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-sand transition-[width] duration-100 ease-linear"
                style={{
                  width:
                    i < shotIndex
                      ? "100%"
                      : i === shotIndex
                        ? `${progress * 100}%`
                        : "0%",
                }}
              />
            </span>
          ))}
        </div>

        <div
          className="relative mt-[21px] h-[415px] w-full touch-pan-y overflow-hidden rounded-2xl bg-white tab:h-auto tab:aspect-[662/415]"
          // A swipe across the shot turns to the next one, or back.
          onTouchStart={(e) => {
            swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          }}
          onTouchEnd={(e) => {
            const from = swipe.current;
            swipe.current = null;
            if (!from) return;
            const dx = e.changedTouches[0].clientX - from.x;
            const dy = e.changedTouches[0].clientY - from.y;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
          }}
        >
          {shots.map((shot, i) => (
            <Image
              key={shot}
              src={shot}
              alt={`${entry.name} — shot ${i + 1}`}
              fill
              sizes="(min-width: 1024px) 662px, 100vw"
              priority={i === 0}
              className={[
                "object-cover transition-opacity duration-500",
                i === shotIndex ? "opacity-100" : "opacity-0",
              ].join(" ")}
            />
          ))}
        </div>

        {/* Under the shot on a tablet, what the wide window has in its gutters:
            every shot as a thumbnail, and the project's facts. */}
        <div className="mt-3 hidden gap-2 md:flex xl:hidden">
          {shots.map((shot, i) => (
            <button
              key={shot}
              type="button"
              onClick={() => goToShot(i)}
              aria-label={`Shot ${i + 1}`}
              aria-current={i === shotIndex ? "true" : undefined}
              className={`relative aspect-[662/415] min-w-0 flex-1 overflow-hidden rounded-lg bg-white transition-opacity ${
                i === shotIndex ? "" : "opacity-50"
              }`}
            >
              <Image src={shot} alt="" fill sizes="25vw" className="object-cover" />
            </button>
          ))}
        </div>
        <dl className="mt-10 hidden grid-cols-3 gap-4 font-mono text-[14px] tracking-[0.28px] uppercase tab:grid tab:text-[16px]">
          {(
            [
              ["industry", entry.industry],
              ["year", entry.year],
              ["Client", entry.client],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1 border-t border-grey/30 pt-3">
              <dt className="text-grey">{label}</dt>
              <dd className="font-bold text-graphite">{value}</dd>
            </div>
          ))}
        </dl>

        {/* Vertical stepper, hung 43px off the right edge of the shot. */}
        <div className="absolute top-[105px] left-[calc(100%+43px)] hidden h-[415px] w-14 flex-col justify-center gap-2.5 xl:flex">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous shot"
            className="relative h-[173px] w-14 rounded-2xl border border-line bg-white hover:border-grey"
          >
            <span className="absolute top-1/2 left-1/2 block size-8 -translate-x-1/2 -translate-y-1/2">
              <Image src="/assets/chevron-up.svg" alt="" fill sizes="32px" className="object-contain" />
            </span>
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next shot"
            className="relative h-[173px] w-14 rounded-2xl border border-line bg-white hover:border-grey"
          >
            <span className="absolute top-1/2 left-1/2 block size-8 -translate-x-1/2 -translate-y-1/2">
              <Image src="/assets/chevron-down.svg" alt="" fill sizes="32px" className="object-contain" />
            </span>
          </button>
        </div>
      </div>

      {entries.length > 1 && (
        <div className="mt-10 flex justify-center gap-4 xl:hidden">
          {entries.map((item, i) => (
            <button
              key={item.name}
              type="button"
              onClick={() => {
                setEntryIndex(i);
                goToShot(0);
              }}
              className={
                i === entryIndex
                  ? "font-mono text-[14px] font-bold text-graphite uppercase"
                  : "font-mono text-[14px] text-grey uppercase"
              }
            >
              {item.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
