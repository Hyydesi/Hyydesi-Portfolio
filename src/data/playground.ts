import { illustrations } from "./illustrations";
import { logos } from "./logos";

/**
 * /playground — the pieces scattered across the field, after the Universe page
 * on pensatori-irrazionali.com. Every picture the site already carries, set
 * side by side whatever it was made for: the illustrations, the named marks,
 * and the project pictures in both their wide and their upright crops.
 *
 * `width` and `height` are the file's own pixels; only their ratio is used,
 * to shape the tile. `title` is what the open view spells out underneath it.
 */
export type PlaygroundItem = {
  src: string;
  title: string;
  width: number;
  height: number;
  /** A ground for a picture cut out on transparency. */
  background?: string;
};

const illustrationItems: PlaygroundItem[] = illustrations.map((piece, i) => ({
  src: `/assets/illustrations/${piece.slug}.webp`,
  title: piece.name ? `${piece.name}, illustration` : `Illustration no. ${String(i + 1).padStart(2, "0")}`,
  width: 754,
  height: 752,
}));

const logoItems: PlaygroundItem[] = logos
  .filter((logo) => logo.name)
  .map((logo) => ({
    src: `/assets/logos/${logo.slug}.webp`,
    title: `${logo.name} logo`,
    width: 754,
    height: 752,
  }));

const projects = [
  { slug: "echo", name: "Echo Verse" },
  { slug: "surfcash", name: "SurfCash" },
  { slug: "newpay", name: "NewPay" },
  { slug: "qash", name: "Qash" },
  { slug: "klever", name: "Klever" },
];

const heroItems: PlaygroundItem[] = projects.map((project) => ({
  src: `/assets/works/hero-${project.slug}.webp`,
  title: `${project.name}, product design`,
  width: 1500,
  height: 1010,
}));

const cardItems: PlaygroundItem[] = projects.map((project) => ({
  src: `/assets/works/card-${project.slug}.webp`,
  title: `${project.name}, key visual`,
  width: 554,
  height: 660,
}));

const portrait: PlaygroundItem = {
  src: "/assets/home-portrait.png",
  title: "Hyydesi Phan, self portrait",
  width: 1087,
  height: 1246,
  background: "var(--color-azure)",
};

/**
 * Dealt out from the four piles in turn, so the squares, the wide pictures and
 * the upright ones are mixed evenly across the field instead of lying in runs.
 */
function deal(...piles: PlaygroundItem[][]) {
  const out: PlaygroundItem[] = [];
  const longest = Math.max(...piles.map((pile) => pile.length));
  for (let i = 0; i < longest; i++) {
    for (const pile of piles) if (pile[i]) out.push(pile[i]);
  }
  return out;
}

export const playgroundItems: PlaygroundItem[] = deal(
  illustrationItems,
  [...heroItems, portrait],
  logoItems,
  cardItems,
);
