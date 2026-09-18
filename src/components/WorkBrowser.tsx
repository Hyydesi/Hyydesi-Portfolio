"use client";

import { useEffect, useMemo, useState } from "react";
import {
  workDeviceFilters,
  workProjects,
  workViews,
  workYears,
} from "@/data/projects";
import { CARD_ENTRANCE_MS, WorkCard } from "./WorkCard";
import { WorkList } from "./WorkList";
import { FilterGroup, WorkShell } from "./WorkShell";
import { useIntroSettled } from "./useIntroSettled";

/**
 * /work — the case studies (Figma 183:14436). The headline, the count and the
 * pinned service row come from WorkShell; what is left here is the rail's own
 * three groups and the grid they filter.
 *
 * The "(5)" beside the headline counts what survives those filters, so the
 * count and the grid are read off the same list.
 */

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
          (year === "all" || project.year === year) &&
          (device === "all" || project.devices.includes(device as "mobile" | "desktop")),
      ),
    [year, device],
  );

  return (
    <WorkShell
      service="Case study"
      count={visible.length}
      intro={intro}
      rail={
        <>
          <FilterGroup label="view" options={workViews} value={view} onChange={setView} />
          <FilterGroup label="year" options={workYears} value={year} onChange={setYear} />
          <FilterGroup
            label="device"
            options={workDeviceFilters}
            value={device}
            onChange={setDevice}
          />
        </>
      }
    >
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
    </WorkShell>
  );
}
