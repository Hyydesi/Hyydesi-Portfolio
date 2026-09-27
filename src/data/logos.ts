/**
 * Figma 218:21395 — /work/logo-design.
 *
 * Twenty-seven plates, laid out as a masonry (see MasonryGrid). Each is one
 * flattened square 2× picture rather than the stack Figma builds it from — a
 * photograph or a flat ground with the mark set over it — for the same reason
 * the case studies' thumbnails are flattened: the artwork is static, so compositing it once
 * beats re-stacking a mark, its wordmark and their backdrop in the DOM.
 *
 * `name` is what the plate says. Eight of the marks are symbols with no
 * wordmark beside them, so they carry no name until one is given; they read
 * as "Logo" to a screen reader and are filed under `mark-NN` in grid order.
 */
export type Logo = {
  slug: string;
  /** The brand as the plate spells it, or "" for a mark that names nobody. */
  name: string;
  /** Which of the rail's industries it answers to; more than one is fine. */
  industry: LogoIndustry[];
  /** "" until the year it shipped is known — it then answers the year group. */
  year: string;
  /** What the plate shows: a mark alone, a mark with its name, or a name alone. */
  kind: "Symbol" | "Symbol & Text" | "Wordmark";
  /**
   * The width-to-height the plate is cut to in the masonry. Every source is
   * square with the mark in the middle: the wide wordmarks take the low cuts,
   * which only lose ground above and below, and the lone symbols the tall ones.
   */
  ratio: number;
};

export type LogoIndustry = (typeof logoIndustries)[number];

/**
 * The rail's two groups (218:21397). "All" leads both and is what the design
 * shows selected, so the lists double as their own initial state.
 */
export const logoIndustries = [
  "all",
  "Finance",
  "Technology",
  "Fashion",
  "Entertainment",
  "Game",
  "Personal Branding",
  "Travel & Events",
] as const;

export const logoYears = ["all", "2026", "2025", "2024", "2023"];

/**
 * In the order Figma lays them out, left to right and down. Industry and year
 * are filled in only where this repo already says so — the five marks that
 * belong to case studies in `projects.ts`, and Hyydesi's own — and are left
 * empty everywhere else rather than guessed; an empty entry answers "all" and
 * nothing else, so the rail works as soon as the rest are filled in.
 */
export const logos: Logo[] = [
  { slug: "surfcash", name: "SurfCash", industry: ["Finance"], year: "2024", kind: "Symbol & Text", ratio: 4 / 3 },
  { slug: "newpay", name: "NewPay", industry: ["Finance"], year: "2025", kind: "Symbol & Text", ratio: 5 / 4 },
  { slug: "klever", name: "Klever", industry: ["Finance"], year: "2025", kind: "Symbol & Text", ratio: 1 },
  { slug: "mark-01", name: "", industry: [], year: "", kind: "Symbol", ratio: 3 / 4 },
  { slug: "qash", name: "Qash", industry: ["Finance"], year: "2025", kind: "Symbol & Text", ratio: 5 / 4 },
  { slug: "mark-02", name: "", industry: [], year: "", kind: "Symbol", ratio: 2 / 3 },
  { slug: "echo-verse", name: "Echo Verse", industry: [], year: "2024", kind: "Symbol & Text", ratio: 4 / 3 },
  { slug: "zpyns", name: "Zpyns", industry: [], year: "", kind: "Symbol & Text", ratio: 1 },
  { slug: "bewanderic", name: "Bewanderic", industry: [], year: "", kind: "Symbol & Text", ratio: 4 / 3 },
  { slug: "citiro", name: "Citiro", industry: [], year: "", kind: "Symbol & Text", ratio: 1 },
  { slug: "solfeggio", name: "Solfeggio", industry: [], year: "", kind: "Symbol & Text", ratio: 1 },
  { slug: "newboss", name: "NewBoss", industry: [], year: "", kind: "Symbol & Text", ratio: 4 / 5 },
  { slug: "mark-03", name: "", industry: [], year: "", kind: "Symbol", ratio: 3 / 4 },
  { slug: "hyydesi-phan", name: "Hyydesi Phan", industry: ["Personal Branding"], year: "", kind: "Wordmark", ratio: 5 / 4 },
  { slug: "mark-04", name: "", industry: [], year: "", kind: "Symbol", ratio: 4 / 5 },
  { slug: "kandle", name: "Kandle", industry: ["Finance"], year: "2025", kind: "Symbol & Text", ratio: 4 / 3 },
  { slug: "uni-fun", name: "Uni.Fun", industry: [], year: "", kind: "Symbol & Text", ratio: 1 },
  { slug: "mark-05", name: "", industry: [], year: "", kind: "Symbol", ratio: 2 / 3 },
  { slug: "atheris", name: "Atheris", industry: [], year: "", kind: "Symbol & Text", ratio: 5 / 4 },
  { slug: "zooro", name: "Zooro", industry: [], year: "", kind: "Symbol & Text", ratio: 4 / 3 },
  { slug: "shard-ai", name: "Shard AI", industry: [], year: "", kind: "Symbol & Text", ratio: 1 },
  { slug: "kredo", name: "Kredo", industry: [], year: "", kind: "Symbol & Text", ratio: 4 / 3 },
  { slug: "mark-06", name: "", industry: [], year: "", kind: "Symbol", ratio: 3 / 4 },
  { slug: "mark-07", name: "", industry: [], year: "", kind: "Symbol", ratio: 4 / 5 },
  { slug: "hubtensor", name: "Hubtensor", industry: [], year: "", kind: "Symbol & Text", ratio: 4 / 5 },
  { slug: "oakx", name: "OAKX", industry: [], year: "", kind: "Symbol & Text", ratio: 5 / 4 },
  { slug: "mark-08", name: "", industry: [], year: "", kind: "Symbol", ratio: 2 / 3 },
];
