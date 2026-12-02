/**
 * /universe — the pieces scattered across the field, after the Universe page
 * on pensatori-irrazionali.com. Only the product mockups from the case studies
 * — the apps and sites shown on phones, laptops and screens, or set out as
 * presentation shots — side by side. The process (research, flows, sketches),
 * the brand work and the photos stay in the case studies.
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

/** [file under /assets/works, what it shows, width, height, ground for a cut-out] */
type Piece = [file: string, label: string, width: number, height: number, background?: string];

const CANVAS = "#f0f0f0";
const WHITE = "#ffffff";

const projects: { name: string; pieces: Piece[] }[] = [
  {
    name: "Echo Verse",
    pieces: [
      ["echo/screens-audio.webp", "audio screens", 2784, 1304],
      ["echo/sign-in.webp", "sign in", 1376, 1080],
      ["echo/posts.webp", "posts", 2784, 1304],
    ],
  },
  {
    name: "SurfCash",
    pieces: [["detail/surfcash-bg.jpg", "cover", 2880, 1500]],
  },
  {
    name: "Qash",
    pieces: [
      ["detail/qash-bg.jpg", "cover", 2732, 2049],
      ["qash/ui-hero.webp", "app", 2880, 1620],
      ["qash/ui-overview.webp", "overview", 1400, 1076],
      ["qash/ui-contact-book.webp", "contact book", 1400, 1076],
      ["qash/ui-credit-card.webp", "credit card", 1400, 1076],
      ["qash/ui-plans.webp", "plans", 1400, 1076],
      ["qash/ui-notifications.webp", "notifications", 1400, 1076],
      ["qash/ui-plan-review.webp", "plan review", 1400, 1076],
      ["qash/ui-wallet.webp", "wallet", 1400, 1076],
      ["qash/ui-team.webp", "team", 1400, 1076],
      ["qash/ui-accounts.webp", "accounts", 1400, 1076],
      ["qash/ui-verify.webp", "verify", 928, 1076],
      ["qash/ui-payment-link.webp", "payment link", 928, 1076],
      ["qash/ui-invoice.webp", "invoice", 928, 1076],
      ["qash/ui-toasts.webp", "toasts", 928, 1204],
    ],
  },
  {
    name: "Klever",
    pieces: [
      ["detail/klever-macbook.jpg", "cover", 2200, 1788],
      ["klever/token-utilities.jpg", "token utilities", 1448, 1086],
    ],
  },
  {
    name: "NewPay",
    pieces: [["detail/newpay-iphone.jpg", "cover", 2200, 2502]],
  },
  // Shots from other work (Figma 843:32479 and on), each its own pile so
  // they spread through the field rather than gathering in one place.
  ...(
    [
      ["Deck", "deck", "presentation", 908, 600],
      ["Wallet", "wallet-app", "app", 908, 600],
      ["Trippo", "trippo", "NFT marketplace", 908, 600],
      ["Veritree", "veritree", "landing page", 908, 600],
      ["Ginu", "ginu", "trading", 908, 600],
      ["Crypto dashboard", "crypto-dashboard", "markets", 908, 600],
      ["Game marketplace", "game-marketplace", "marketplace", 908, 600],
      ["OTC", "otc-trading", "landing page", 908, 600],
      ["Shard AI", "shard-ai", "landing page", 908, 600],
      ["Foxie", "foxie", "app", 908, 600],
      ["Sign up", "sign-up", "create account", 908, 600],
      ["Penguin", "penguin", "choose character", 908, 600],
      ["Search bar", "search-bar", "landing page", 908, 600],
      ["Retro AI", "retro-ai", "app", 1368, 700],
      ["Incubator", "incubator", "landing page", 1368, 700],
      ["Tournament", "tournament", "esports", 1368, 700],
      ["Mecha", "mecha", "landing page", 1368, 700],
      ["Golden Apple", "golden-apple", "marketplace", 1368, 700],
    ] as const
  ).map(([name, file, label, width, height]) => ({
    name,
    pieces: [[`universe/${file}.webp`, label, width, height] as Piece],
  })),
];

const piles: PlaygroundItem[][] = projects.map(({ name, pieces }) =>
  pieces.map(([file, label, width, height, background]) => ({
    src: `/assets/works/${file}`,
    title: `${name}, ${label}`,
    width,
    height,
    background,
  })),
);

/**
 * Dealt out so each project's pictures are spread evenly through the field,
 * however many it has: each picture goes at its own share of the way through
 * its pile, so Qash's forty-odd don't all end up at the back behind the
 * shorter piles.
 */
function deal(...piles: PlaygroundItem[][]) {
  return piles
    .flatMap((pile, p) => pile.map((item, i) => ({ item, at: (i + 0.5) / pile.length, p })))
    .sort((a, b) => a.at - b.at || a.p - b.p)
    .map(({ item }) => item);
}

export const playgroundItems: PlaygroundItem[] = deal(...piles);

/**
 * What the field opens on: these six, three across and two down, the camera
 * set on the middle of them (PlaygroundUniverse). The rest are dealt round
 * them as usual.
 */
export const playgroundOpening: string[][] = [
  ["game-marketplace", "otc-trading", "shard-ai"],
  ["search-bar", "retro-ai", "incubator"],
].map((row) => row.map((file) => `/assets/works/universe/${file}.webp`));
