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
        <FilterGroup label="year" options={illustrationYears} value={year} onChange={setYear} />
      }
    >
      <MasonryGrid
        plates={visible.map((piece) => ({
          key: piece.slug,
          src: `/assets/illustrations/${piece.slug}.webp`,
          alt: piece.name || "Illustration",
          ratio: piece.ratio,
          tags: [
            `No. ${piece.slug.replace("illo-", "")}`,
            ...(piece.name ? [piece.name] : []),
            ...(piece.year ? [piece.year] : []),
          ],
        }))}
      />
    </WorkShell>
  );
}
