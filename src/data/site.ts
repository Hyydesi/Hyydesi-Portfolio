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

/**
 * What the nav keeps once it collapses on scroll (Figma 150:10275) — one link
 * beside the hamburger.
 */
export const compactNavLinks: NavLink[] = [{ label: "work", href: "/work", ready: true }];

/** The five-item list in the Home nav and in the full-screen menu. */
export const navLinks: NavLink[] = [
  { label: "work", href: "/work", ready: true },
  { label: "about hyy", href: "/#about", ready: true },
  { label: "blog", href: "/blog", ready: false },
  { label: "playground", href: "/playground", ready: false },
  { label: "contact", href: "/#contact", ready: true },
];

/**
 * The clusters of small notes dotted across the home hero. Each is three
 * lines that fill in together and then clear away from the front, the way the
 * reference recording does it — the lines advance by the same fraction, so
 * they start and finish together whatever their length.
 *
 * Placeholder copy — swap the strings freely, but mind the width. The column
 * left of the face is 146px and the channel between the lettering and the
 * birthday photo is 138px, which at this size and tracking is about sixteen
 * characters; a longer line in either reaches under the artwork. The band
 * below the lettering has far more room, so those clusters can run longer —
 * around twenty-eight characters before neighbours start to touch. `x`/`y` are percentages of the 1440x750 hero frame and sit
 * in the gaps the artwork leaves, so moving one far is likely to land it under
 * the face, the lettering or the wordmark. `delay` staggers the clusters so
 * they do not all start together.
 */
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
  studio: "NINEFIVESEVEN Studio",
  after:
    ". I mix art with technology — building brands, shaping interfaces, giving cold machines a soul. Or at least a personality. As long as it stops feeling like a machine",
};

export type ScatterCluster = { lines: string[]; x: number; y: number; delay: number };

export const scatterClusters: ScatterCluster[] = [
  // Left column — 146px of clear space beside the face.
  { lines: ["Ho Chi Minh City", "Working globally", "Since 2019"], x: 1.2, y: 27, delay: 0 },
  { lines: ["Product design", "Brand identity", "Motion and type"], x: 1.2, y: 43, delay: 2400 },
  { lines: ["Figma, Framer", "After Effects", "Blender, Cinema"], x: 1.2, y: 57, delay: 1100 },

  // The 138px channel between the lettering and the birthday photo.
  { lines: ["Selected work", "Awwwards site", "Framer market"], x: 63, y: 21, delay: 700 },
  { lines: ["Interfaces", "Type systems", "Art direction"], x: 63, y: 40, delay: 3000 },
  { lines: ["Studio work", "Freelance too", "Long term ok"], x: 63, y: 57, delay: 1800 },

  // The open band under the lettering, above the wordmark — full width here.
  { lines: ["Currently building", "A quieter internet", "One screen at a time"], x: 13, y: 70, delay: 3600 },
  { lines: ["Open for new work", "Say hello anytime", "Reply within a day"], x: 37, y: 70, delay: 2100 },
  { lines: ["Nine years in", "Still counting", "Still curious"], x: 60, y: 70, delay: 900 },
  { lines: ["Scroll for the work", "Or just say hi", "Either is fine"], x: 82, y: 70, delay: 4200 },
];

export const skills = [
  "UX/UI DESIGN",
  "graphic design",
  "BRANDING",
  "FRAMER",
  "MOTION",
];

export const reels = [
  "/assets/reel-1.png",
  "/assets/nazvo.png",
  "/assets/reel-3.png",
  "/assets/reel-4.png",
];
