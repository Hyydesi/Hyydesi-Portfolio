"use client";

import { useMemo, useState } from "react";
import { illustrationYears, illustrations } from "@/data/illustrations";
import { MasonryGrid } from "./MasonryGrid";
import { FilterGroup, WorkShell } from "./WorkShell";
import { useIntroSettled } from "./useIntroSettled";

/**
 * /work/illustration (Figma 233:25715) — the same frame as the logos, with a
 * rail of years alone, and the pieces laid out as a masonry wall.
 */
export function IllustrationBrowser() {
  const [year, setYear] = useState(illustrationYears[0]);
  const settled = useIntroSettled();

  const visible = useMemo(
    () => illustrations.filter((piece) => year === "all" || piece.year === year),
    [year],
  );

  return (
    <WorkShell
      service="Illustration"
      count={visible.length}
      intro={settled}
      rail={
        // The years are listed but held off until the pieces have theirs:
        // as things stand each would show nothing.
        <FilterGroup
          label="year"
          options={illustrationYears}
          value={year}
          onChange={setYear}
          disabled={illustrationYears.filter((option) => option !== "all")}
        />
      }
    >
      <MasonryGrid
        plates={visible.map((piece) => ({
          key: piece.slug,
          src: `/assets/illustrations/${piece.slug}.webp`,
          alt: piece.name || "Illustration",
          ratio: piece.ratio,
        }))}
      />
    </WorkShell>
  );
}
