/**
 * Figma 233:25715 — /work/illustration.
 *
 * Eighteen pieces in Figma's order, each a flattened 2× square picture at
 * `/assets/illustrations/<slug>.webp`, laid out as a masonry (see
 * MasonryGrid). `name` is set only where the piece names itself (a title
 * lettered into the artwork);
 * the rest read as "Illustration" to a screen reader.
 *
 * `year` is left empty until it is known — an empty entry answers "all" and
 * nothing else, so the rail works as soon as the years are filled in.
 */
export type Illustration = {
  slug: string;
  name: string;
  year: string;
  /**
   * The width-to-height the plate is cut to in the masonry. Every source is
   * square; the standing figures take the tall cuts, and anything with
   * lettering near its edges stays square so none of it is lost.
   */
  ratio: number;
};

export const illustrations: Illustration[] = [
  { slug: "illo-01", name: "", year: "", ratio: 3 / 4 },
  { slug: "illo-02", name: "Yozung", year: "", ratio: 1 },
  { slug: "illo-03", name: "", year: "", ratio: 1 },
  { slug: "illo-04", name: "", year: "", ratio: 4 / 5 },
  { slug: "illo-05", name: "", year: "", ratio: 3 / 4 },
  { slug: "illo-06", name: "", year: "", ratio: 4 / 5 },
  { slug: "illo-07", name: "", year: "", ratio: 4 / 5 },
  { slug: "illo-08", name: "Zisse", year: "", ratio: 1 },
  { slug: "illo-09", name: "", year: "", ratio: 2 / 3 },
  { slug: "illo-10", name: "Humble", year: "", ratio: 1 },
  { slug: "illo-11", name: "", year: "", ratio: 1 },
  { slug: "illo-12", name: "", year: "", ratio: 3 / 4 },
  { slug: "illo-13", name: "", year: "", ratio: 2 / 3 },
  { slug: "illo-14", name: "", year: "", ratio: 4 / 5 },
  { slug: "illo-15", name: "Seulgi", year: "", ratio: 4 / 5 },
  { slug: "illo-16", name: "", year: "", ratio: 1 },
  { slug: "illo-17", name: "", year: "", ratio: 2 / 3 },
  { slug: "illo-18", name: "", year: "", ratio: 1 },
];

/** The rail's one group (233:25718), taken back to 2021 by request. */
export const illustrationYears = ["all", "2026", "2025", "2024", "2023", "2022", "2021"];
