"use client";

import { useEffect, useMemo, useState } from "react";
import {
  workDeviceFilters,
  workDisciplines,
  workProjects,
  workViews,
  workYears,
} from "@/data/projects";
import { BlockReveal } from "./BlockReveal";
import { CARD_ENTRANCE_MS, WorkCard } from "./WorkCard";
import { WorkList } from "./WorkList";
import { useIntroSettled } from "./useIntroSettled";

/**
 * /work — the headline, the four filter groups and the grid (Figma 183:14436),
 * with the pinning the design's scroll frame calls for (184:18287).
 *
 * Two things stay put once the page moves: the discipline row comes to rest
 * directly under the nav, and the left-hand rail settles just below it. Both
 * are plain `sticky` — their resting offsets, 76 and 173, are lifted straight
 * off the scroll frame, which is also where the gap between them comes from.
 *
 * Everything is one component because the "(5)" beside the headline counts
 * what survives the filters, so the heading and the grid have to share state.
 *
 * The whole page is laid out on the design's 1440 grid: a 246px left column
 * (the rail sits in its first 63px) and the rest for the cards. Below `lg`
 * that folds — the rail becomes a wrapped row above the work, the cards go to
 * one column, and nothing pins, because the nav is a different shape down
 * there and a bar pinned at 76px would land across the wordmark.
 */

/** Where the discipline row and the rail come to rest (184:18309 / 184:18289). */
const BAR_TOP = 76;
const RAIL_TOP = 173;

/**
 * At rest the rail's first label sits level with the pill, 24px below the
 * divider; pinned, it sits at 173 with nothing above it. The 24 is therefore
 * the rail's own padding and the pin is set that much higher, which is the
 * only way one box can be right in both places.
 */
const RAIL_PAD = 24;

/**
 * The entrance on first load: the headline's block reveal runs first, then
 * each card's picture opens a beat after the one before it, its headline
 * following once the picture is mostly in.
 */
const CARD_DELAY_MS = 470;
const CARD_STAGGER_MS = 120;
/** Long enough for the last card to finish, with a little to spare. */
const ENTRANCE_MS =
  CARD_DELAY_MS + (workProjects.length - 1) * CARD_STAGGER_MS + CARD_ENTRANCE_MS + 200;

export function WorkBrowser() {
  const [discipline, setDiscipline] = useState(workDisciplines[0]);
  const [view, setView] = useState<(typeof workViews)[number]>("grid");
  const [year, setYear] = useState(workYears[0]);
  const [device, setDevice] = useState(workDeviceFilters[0]);

  // The entrance plays once, over what is on the page when it first loads;
  // anything the filters bring in afterwards simply appears. `intro` is false
  // while it waits for the loading screen and the fonts, true while it plays,
  // and null once it is over.
  const settled = useIntroSettled();
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    if (!settled) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setEntering(false);
      return;
    }
    const id = window.setTimeout(() => setEntering(false), ENTRANCE_MS);
    return () => window.clearTimeout(id);
  }, [settled]);
  const intro = entering ? settled : null;

  const visible = useMemo(
    () =>
      workProjects.filter(
        (project) =>
          (discipline === workDisciplines[0] || project.discipline === discipline) &&
          (year === "all" || project.year === year) &&
          (device === "all" || project.devices.includes(device as "mobile" | "desktop")),
      ),
    [discipline, year, device],
  );

  return (
    <>
      {/* The strip the pinned row scrolls under. It sits below the nav (z-40)
          and above the cards, so the work disappears cleanly into the top of
          the window instead of running up behind the clock. */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 z-10 hidden bg-canvas lg:block"
        style={{ height: BAR_TOP }}
      />

      <section className="border-b border-grey/30 px-4 pb-4">
        <div className="flex items-center justify-between gap-8 lg:pl-[246px]">
          <h1 className="max-w-[539px] font-display text-[40px] leading-[44px] text-strong sm:text-[60px] sm:leading-[66px]">
            <BlockReveal text="All success stories" play={intro} />
          </h1>
          <p className="font-text text-[48px] leading-[74px] text-navy sm:text-[80px]">
            ({visible.length})
          </p>
        </div>
      </section>

      <div className="flex flex-col px-4 pt-4 lg:flex-row">
        <aside
          className="mb-10 shrink-0 pt-6 lg:mb-0 lg:sticky lg:w-[246px] lg:self-start"
          style={{ top: RAIL_TOP - RAIL_PAD }}
        >
          <div className="flex flex-row flex-wrap gap-x-12 gap-y-6 text-[14px] uppercase lg:flex-col lg:gap-10">
            <Group label="view" options={[...workViews]} value={view} onChange={setView} />
            <Group label="year" options={workYears} value={year} onChange={setYear} />
            <Group
              label="device"
              options={workDeviceFilters}
              value={device}
              onChange={setDevice}
            />
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <div
            className="no-scrollbar z-10 flex items-center gap-8 overflow-x-auto bg-canvas py-6 lg:sticky lg:justify-between lg:gap-0 lg:overflow-visible"
            style={{ top: BAR_TOP }}
          >
            {workDisciplines.map((name) => {
              const on = name === discipline;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setDiscipline(name)}
                  className={[
                    "flex shrink-0 items-center font-text uppercase whitespace-nowrap transition-colors",
                    on
                      ? "gap-2 bg-navy px-4 py-1 text-[14px] leading-none text-white"
                      : "gap-2 text-[16px] leading-none text-strong hover:text-navy",
                  ].join(" ")}
                >
                  <span
                    aria-hidden
                    className={[
                      "shrink-0 rounded-full",
                      on ? "size-[5px] bg-white" : "size-[8px] bg-sand",
                    ].join(" ")}
                  />
                  {name}
                </button>
              );
            })}
          </div>

          {visible.length === 0 ? (
            <p className="py-24 font-mono text-[14px] tracking-[0.28px] text-grey uppercase">
              Nothing under those filters yet.
            </p>
          ) : view === "list" ? (
            <WorkList projects={visible} />
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-x-4 gap-y-10 lg:grid-cols-2">
              {visible.map((project, i) => (
                <WorkCard
                  key={project.slug}
                  project={project}
                  priority={i === 0}
                  intro={intro}
                  delay={CARD_DELAY_MS + i * CARD_STAGGER_MS}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/**
 * One labelled stack in the rail. The chosen entry is the only one set in the
 * display face, which is what gives it both its weight and its colour.
 */
function Group<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: T[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="font-text leading-none text-faint">{label}</p>
      <div className="flex flex-row gap-4 lg:flex-col">
        {options.map((option) => {
          const on = option === value;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(option)}
              className={[
                "text-left uppercase transition-colors",
                on
                  ? "font-display leading-[18px] text-navy"
                  : "font-text leading-none text-strong hover:text-navy",
              ].join(" ")}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
