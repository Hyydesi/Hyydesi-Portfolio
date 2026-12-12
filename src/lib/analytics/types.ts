/**
 * What the tracker (components/Tracker.tsx) sends and what the store keeps.
 * One Session per visit: a visit ends after 30 minutes without activity.
 */

/** Bands the page is cut into, top to bottom, for attention and depth. */
export const BANDS = 20;

/** Click flags. */
export const RAGE = 1;
export const DEAD = 2;

/** Gaze sample sources. */
export const GAZE_PREDICTED = 0;
export const GAZE_POINTER = 1;

export type Vitals = {
  /** Largest Contentful Paint, ms — only on the page the visit landed on. */
  lcp?: number;
  /** Cumulative Layout Shift while the page was open. */
  cls?: number;
  /** Slowest interaction (an INP stand-in), ms. */
  inp?: number;
  /** Time to first byte, ms — landing page only. */
  ttfb?: number;
};

/** One page seen within a visit. Sent whole on every flush, so it overwrites. */
export type PageView = {
  id: string;
  path: string;
  /** When the page was opened, epoch ms. */
  t0: number;
  /** Time the tab was visible and the visitor not idle, ms. */
  active: number;
  /** ms from opening to the first click, key or scroll; absent if none. */
  firstInput?: number;
  /** Furthest the bottom of the window reached, as a share of the page. */
  maxDepth: number;
  /** Where the bottom of the window was at the last flush — the exit depth. */
  depth: number;
  /** The last h1–h3 above the middle of the window at the last flush. */
  heading?: string;
  /** Viewport and page size, px. */
  vw: number;
  vh: number;
  docH: number;
  /** ms each band of the page spent on screen. */
  att: number[];
  /** Pointer samples: [x as share of vw, y in page px, ms since t0]. */
  moves: [number, number, number][];
  /** Clicks / taps: [x share, page y, ms since t0, label, flags (RAGE | DEAD)]. */
  clicks: [number, number, number, string, number][];
  /** Scroll samples: [ms since t0, scrollY]. */
  scrolls: [number, number][];
  /**
   * Estimated gaze, one sample per half second of steady viewing:
   * [x share, page y, ms since t0, source]. Follows the pointer while it is
   * moving, and otherwise the reading focus of the window (see Tracker).
   */
  gaze: [number, number, number, number][];
  /** Areas of interest the gaze landed on: [label, ms dwelt, ms to first fixation]. */
  aoi: [string, number, number][];
  /** Times the visitor scrolled back up to re-read (> 300px upward). */
  scrollBacks: number;
  /** Text copied (first 60 characters). */
  copies: string[];
  /** Script errors on this page (first 100 characters each). */
  errors: string[];
  vitals: Vitals;
};

export type Utm = { source?: string; medium?: string; campaign?: string };

export type Beacon = {
  sid: string;
  vid: string;
  /** Which visit this is for the visitor (1 = first). */
  n: number;
  screen: [number, number];
  lang: string;
  tz: string;
  ref: string;
  utm: Utm;
  /** Signs of an automated browser the page could see (see Tracker). */
  hints?: string[];
  pages: PageView[];
};

export type Geo = {
  country?: string;
  region?: string;
  city?: string;
  lat?: number;
  lon?: number;
};

export type Session = {
  sid: string;
  vid: string;
  n: number;
  start: number;
  updated: number;
  device: "mobile" | "tablet" | "desktop";
  browser: string;
  os: string;
  screen: [number, number];
  lang: string;
  tz: string;
  /** Referrer host, "" for direct. */
  ref: string;
  utm?: Utm;
  /** The app whose built-in browser opened the site ("" for none). */
  app?: string;
  /** Signs of an automated browser, from the tracker. */
  hints?: string[];
  /**
   * A keyed hash of the visitor's IP (ip.ts), so visits from one address can
   * be told apart and named without the address itself being kept.
   */
  ip?: string;
  geo: Geo;
  pages: PageView[];
};
