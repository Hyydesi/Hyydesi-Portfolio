"use client";

import { useMemo, useState } from "react";
import {
  type LogoIndustry,
  logoIndustries,
  logoYears,
  logos,
} from "@/data/logos";
import { MasonryGrid } from "./MasonryGrid";
import { FilterGroup, WorkShell } from "./WorkShell";
import { useIntroSettled } from "./useIntroSettled";

/**
 * /work/logo-design — the marks (Figma 218:21395). The same frame the case
 * studies are in, with the rail's groups swapped for industry and year and
 * the cards for a masonry wall of plates (see MasonryGrid), each tagged with
 * what kind of mark it is, its industries and its year where known.
 */
export function LogoBrowser() {
  const [industry, setIndustry] = useState<LogoIndustry>(logoIndustries[0]);
  const [year, setYear] = useState(logoYears[0]);

  // The headline's reveal plays as soon as the page is its own — it is above
  // the fold, so there is nothing to wait to be scrolled to.
  const settled = useIntroSettled();

  const visible = useMemo(
    () =>
      logos.filter(
        (logo) =>
          (industry === "all" || logo.industry.includes(industry)) &&
          (year === "all" || logo.year === year),
      ),
    [industry, year],
  );

  return (
    <WorkShell
      service="Logo design"
      count={visible.length}
      intro={settled}
      rail={
        <>
          <FilterGroup
            label="industry"
            options={logoIndustries}
            value={industry}
            onChange={setIndustry}
          />
          <FilterGroup label="year" options={logoYears} value={year} onChange={setYear} />
        </>
      }
    >
      <MasonryGrid
        plates={visible.map((logo) => ({
          key: logo.slug,
          src: `/assets/logos/${logo.slug}.webp`,
          alt: logo.name || "Logo",
          ratio: logo.ratio,
          tags: [logo.kind, ...logo.industry, ...(logo.year ? [logo.year] : [])],
        }))}
      />
    </WorkShell>
  );
}
