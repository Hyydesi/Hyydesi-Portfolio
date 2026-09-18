/**
 * Figma 233:25715 — /work/illustration.
 *
 * Eighteen square plates in Figma's order, left to right and down, each a
 * flattened 2× picture at `/assets/illustrations/<slug>.webp`. `name` is set
 * only where the piece names itself (a title lettered into the artwork);
 * the rest read as "Illustration" to a screen reader.
 *
 * `year` is left empty until it is known — an empty entry answers "all" and
 * nothing else, so the rail works as soon as the years are filled in.
 */
export type Illustration = { slug: string; name: string; year: string };

export const illustrations: Illustration[] = [
  { slug: "illo-01", name: "", year: "" },
  { slug: "illo-02", name: "Yozung", year: "" },
  { slug: "illo-03", name: "", year: "" },
  { slug: "illo-04", name: "", year: "" },
  { slug: "illo-05", name: "", year: "" },
  { slug: "illo-06", name: "", year: "" },
  { slug: "illo-07", name: "", year: "" },
  { slug: "illo-08", name: "Zisse", year: "" },
  { slug: "illo-09", name: "", year: "" },
  { slug: "illo-10", name: "Humble", year: "" },
  { slug: "illo-11", name: "", year: "" },
  { slug: "illo-12", name: "", year: "" },
  { slug: "illo-13", name: "", year: "" },
  { slug: "illo-14", name: "", year: "" },
  { slug: "illo-15", name: "Seulgi", year: "" },
  { slug: "illo-16", name: "", year: "" },
  { slug: "illo-17", name: "", year: "" },
  { slug: "illo-18", name: "", year: "" },
];

/** The rail's one group (233:25718), taken back to 2021 by request. */
export const illustrationYears = ["all", "2026", "2025", "2024", "2023", "2022", "2021"];
