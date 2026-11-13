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
 * wordmark beside them, filed under `mark-NN` in grid order; those Hyydesi
 * has named carry it, and the rest read as "Logo" to a screen reader.
 */
export type Logo = {
  slug: string;
  /** The brand as the plate spells it, or "" for a mark that names nobody. */
  name: string;
  /** Which of the rail's industries it answers to; more than one is fine. */
  industry: LogoIndustry[];
  /** "" until the year it shipped is known — it then answers the year group. */
  year: string;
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
  "Travel & Events",
  "Game",
  "Personal Branding",
] as const;

export const logoYears = ["all", "2026", "2025", "2024", "2023"];

/**
 * In the order Figma lays them out, left to right and down. Industries and
 * years are as Hyydesi filed them; a year not given yet is left empty rather
 * than guessed, and answers "all" and nothing else.
 */
export const logos: Logo[] = [
  { slug: "surfcash", name: "SurfCash", industry: ["Finance"], year: "2024", ratio: 4 / 3 },
  { slug: "newpay", name: "NewPay", industry: ["Finance"], year: "2025", ratio: 5 / 4 },
  { slug: "klever", name: "Klever", industry: ["Finance"], year: "2025", ratio: 1 },
  { slug: "mark-01", name: "", industry: ["Personal Branding"], year: "2023", ratio: 3 / 4 },
  { slug: "qash", name: "Qash", industry: ["Finance"], year: "2025", ratio: 5 / 4 },
  { slug: "mark-02", name: "Esportify", industry: ["Game"], year: "2025", ratio: 2 / 3 },
  { slug: "echo-verse", name: "Echo Verse", industry: ["Entertainment"], year: "2024", ratio: 4 / 3 },
  { slug: "zpyns", name: "Zpyns", industry: ["Technology"], year: "2024", ratio: 1 },
  { slug: "bewanderic", name: "Bewanderic", industry: ["Travel & Events"], year: "2024", ratio: 4 / 3 },
  { slug: "citiro", name: "Citiro", industry: ["Travel & Events"], year: "2025", ratio: 1 },
  { slug: "solfeggio", name: "Solfeggio", industry: ["Fashion"], year: "2023", ratio: 1 },
  { slug: "newboss", name: "NewBoss", industry: ["Game"], year: "2025", ratio: 4 / 5 },
  { slug: "mark-03", name: "Aurum", industry: ["Finance"], year: "2025", ratio: 3 / 4 },
  { slug: "hyydesi-phan", name: "Hyydesi Phan", industry: ["Personal Branding"], year: "2026", ratio: 5 / 4 },
  { slug: "mark-04", name: "G-Club", industry: ["Game"], year: "2025", ratio: 4 / 5 },
  { slug: "kandle", name: "Kandle", industry: ["Finance"], year: "2025", ratio: 4 / 3 },
  { slug: "uni-fun", name: "Uni.Fun", industry: ["Finance"], year: "2024", ratio: 1 },
  { slug: "mark-05", name: "", industry: ["Finance"], year: "2025", ratio: 2 / 3 },
  { slug: "atheris", name: "Atheris", industry: ["Technology"], year: "2025", ratio: 5 / 4 },
  { slug: "zooro", name: "Zooro", industry: ["Finance"], year: "2023", ratio: 4 / 3 },
  { slug: "shard-ai", name: "Shard AI", industry: ["Technology"], year: "2024", ratio: 1 },
  { slug: "kredo", name: "Kredo", industry: ["Finance"], year: "2025", ratio: 4 / 3 },
  { slug: "mark-06", name: "", industry: ["Finance"], year: "2025", ratio: 3 / 4 },
  { slug: "mark-07", name: "NewBoss", industry: ["Game"], year: "2025", ratio: 4 / 5 },
  { slug: "hubtensor", name: "Hubtensor", industry: ["Technology"], year: "2024", ratio: 4 / 5 },
  { slug: "oakx", name: "OAKX", industry: ["Finance"], year: "2025", ratio: 5 / 4 },
  { slug: "mark-08", name: "", industry: ["Finance"], year: "2025", ratio: 2 / 3 },
];
