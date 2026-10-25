/**
 * Figma 231:25535 — /work/motion-design.
 *
 * Two films, each a full-width 16:9 Vimeo player with its title, year and a
 * "Watch video" link under it. The player loops silently in place as a
 * preview; a click anywhere on it, or on the link, opens the film on Vimeo in
 * a new tab.
 */
export type MotionFilm = {
  slug: string;
  /** Set in the display face in square brackets, as the design does. */
  title: string;
  year: string;
  /** Vimeo's numeric id — the embed and the page link are both built from it. */
  vimeoId: string;
  /** Vimeo's own thumbnail, 1920 wide, shown until the player is playing. */
  poster: string;
};

export const motionFilms: MotionFilm[] = [
  {
    slug: "newpay",
    title: "[NewPay Design Language]",
    year: "2026",
    vimeoId: "1222122809",
    poster: "/motion/newpay-poster.jpg",
  },
  {
    slug: "qash",
    title: "[Qash Product Launch Video]",
    year: "2025",
    vimeoId: "1227928757",
    poster: "/motion/qash-poster.jpg",
  },
];

/** The rail's one group (231:25543). */
export const motionYears = ["all", "2026", "2025"];
