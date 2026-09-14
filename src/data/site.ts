export const site = {
  name: "Hyydesi Phan",
  email: "phanhuythe77631@gmail.com",
  /** Shown as "Working Globally — <city> <local time>" in the nav and menu. */
  city: "HCMC",
  timeZone: "Asia/Ho_Chi_Minh",
  intro:
    "Hi there, I’m Hyydesi, a product designer with a passion for combining technology and art , like a bridge, I bring the softness of aesthetics into the tech world, and make technology more friendly and accessible to people.",
  introShort:
    "Hi there, I’m Hyydesi, a product designer with a passion for combining technology and art , like a bridge",
};

export type Social = {
  label: string;
  href: string;
  /** Full 56×56 artwork exported from Figma (card + glyph baked in). */
  card?: string;
  /** Bare glyph that sits inside a white rounded card. */
  glyph?: string;
  glyphWidth?: number;
  glyphHeight?: number;
};

export const socials: Social[] = [
  {
    label: "Behance",
    href: "https://www.behance.net/",
    glyph: "/assets/icon-behance.svg",
    glyphWidth: 28.531,
    glyphHeight: 18.771,
  },
  { label: "Telegram", href: "https://t.me/", card: "/assets/icon-telegram-card.svg" },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/",
    glyph: "/assets/icon-linkedin.svg",
    glyphWidth: 29,
    glyphHeight: 28,
  },
  { label: "X", href: "https://x.com/", card: "/assets/icon-x-card.svg" },
];

export type NavLink = {
  label: string;
  href: string;
  /**
   * `false` for the two destinations the design lists but the site doesn't
   * have yet — they render in the same style but don't navigate. Flip to
   * `true` once /blog and /playground exist.
   */
  ready: boolean;
};

/** The links in the nav (Figma 150:10275), beside the square that opens the menu. */
export const compactNavLinks: NavLink[] = [
  { label: "work", href: "/work", ready: true },
  { label: "info", href: "/#about", ready: true },
];

/** The five-item list in the Home nav and in the full-screen menu. */
export const navLinks: NavLink[] = [
  { label: "work", href: "/work", ready: true },
  { label: "about hyy", href: "/#about", ready: true },
  { label: "blog", href: "/blog", ready: false },
  { label: "playground", href: "/playground", ready: false },
  { label: "contact", href: "/#contact", ready: true },
];

/**
 * The screensaver (IdleScreen): the words it drifts between and the colours
 * it cuts through on each bounce — the palette sampled off the reference
 * recording. Add words freely; a phrase over eight characters is set smaller.
 */
export const idleWords = ["Hyydesi", "Phan", "Product Designer", "Visual Narrator"];
export const idleColors = ["#8fd6f2", "#8f8cf2", "#e08ae8", "#f2908e", "#f2dc9a", "#a8ee7a"];

/** The role line in the nav (Figma 150:10265). */
export const navRole = "Product Designer, Brand Designer";

/** The language switcher in the nav; the inactive one sits in `faint`. */
export const languages = [
  { code: "VN", active: false },
  { code: "EN", active: true },
];

/**
 * The bio paragraph on the hero (Figma `155:13467`), split so the studio name
 * can carry its own weight and colour.
 */
export const heroBio = {
  before: "Product Designer & Brand Designer. Founder of ",
  studio: "NINEFIVESEVEN",
  after:
    ". I mix art with technology — building brands, shaping interfaces, giving cold machines a soul. Or at least a personality. As long as it stops feeling like a machine",
};

export type ScatterCluster = { lines: string[]; x: number; y: number; delay: number };

/**
 * The clusters of small notes dotted across the home hero. Each is three
 * lines that fill in together and then clear away from the front, the way the
 * reference recording does it — the lines advance by the same fraction, so
 * they start and finish together whatever their length.
 *
 * Placeholder copy — swap the strings freely, but mind the width. Each spot
 * is about twenty characters wide at this size and tracking; a longer line
 * runs past its spot and can reach the lettering or the bio. `x`/`y` are the
 * cluster's top-left corner as percentages of the 1440x750 hero frame, so
 * moving one far is likely to land it on the lettering, the bio or the nav.
 * They are spread over every clear stretch of the frame — the strip under the
 * nav, the bands either side of the lettering, either side of the bio, and the
 * foot of the frame below it — with the lettering (37–63% across, 26–62%
 * down) and the bio (25–75% across, 71–86% down) kept clear. `delay` staggers the clusters so they do not all start together.
 */
export const scatterClusters: ScatterCluster[] = [
  // Under the nav, either side of the top of the lettering.
  { lines: ["Ho Chi Minh City", "Working globally", "Since 2019"], x: 4, y: 21, delay: 0 },
  { lines: ["Currently building", "A quieter internet", "One screen at a time"], x: 20.5, y: 30, delay: 3600 },
  { lines: ["Selected work", "Awwwards site", "Framer market"], x: 68, y: 21, delay: 700 },
  { lines: ["Studio work", "Freelance too", "Long term ok"], x: 84, y: 34, delay: 1800 },

  // Flanking the lettering.
  { lines: ["Product design", "Brand identity", "Motion and type"], x: 5, y: 44, delay: 2400 },
  { lines: ["Figma, Framer", "After Effects", "Blender, Cinema"], x: 23, y: 57, delay: 1100 },
  { lines: ["Interfaces", "Type systems", "Art direction"], x: 67, y: 49, delay: 3000 },

  // Either side of the bio.
  { lines: ["Brand systems", "Motion language", "Type in use"], x: 5, y: 74, delay: 2700 },
  { lines: ["Based in Saigon", "GMT plus seven", "Remote friendly"], x: 81, y: 66, delay: 400 },
  { lines: ["Nine years in", "Still counting", "Still curious"], x: 80, y: 81, delay: 900 },

  // The foot of the frame, under the bio.
  { lines: ["Open for new work", "Say hello anytime", "Reply within a day"], x: 34, y: 89.5, delay: 2100 },
  { lines: ["Pixels with a soul", "Machines with manners", "Made in HCMC"], x: 57, y: 89.5, delay: 1500 },
];

/**
 * The rails either side of the About stage (Figma 164:12960 / 164:12980). Both
 * columns carry the same twenty words — the left one flush left, the right one
 * flush right — and they hold still while the middle of the stage scrolls.
 */
export const aboutWords = [
  "soul",
  "pixels",
  "unreal",
  "craft",
  "flow",
  "human",
  "technology",
  "narrator",
  "worlds",
  "identity",
  "work",
  "approachable",
  "motion",
  "systems",
  "curious",
  "machine",
  "translate",
  "playful",
  "brand",
  "ship",
];

/** Figma 175:10709 — the centre column of the About stage. */
export const about = {
  heading: "Xin chào, I’m Hyydesi, a designer with a passion for combining technology and art.",
  body: "Designer with 3 years of experience in Graphic and Product design, primarily working in the blockchain space. I've collaborated with both local and international clients to design digital products that are widely used and deeply connected to brand identity.",
};

/**
 * Figma 164:12913 — the list the brackets open onto. It opens on the first
 * entry and then rides up through the navy bar one at a time, so the order is
 * the order they are read in.
 */
export const disciplines = [
  "product design",
  "brand design",
  "motion design",
  "graphic design",
];

/** Figma 150:10530 — the footer the navy window opens onto. */
export const footer = {
  heading: "Let’s create a remarkable journey",
  contacts: [
    { label: "Email", value: site.email, href: `mailto:${site.email}` },
    { label: "X", value: "Hyydesi Phan (@Dehayshj)", href: "https://x.com/Dehayshj" },
    { label: "Telegram", value: "@hyydesi", href: "https://t.me/hyydesi" },
  ],
  /** Alt text for the hand-drawn lettering across the bottom. */
  lettering: "Hyydesi Phan",
  credit: ["Made by", "ninefive seven"],
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/" },
    { label: "Behance", href: "https://www.behance.net/" },
    { label: "Linkedin", href: "https://www.linkedin.com/" },
  ],
};
