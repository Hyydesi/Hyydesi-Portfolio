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

/** The menu's row (Figma 277:29491), which adds Instagram second. */
export const menuSocials: Social[] = [
  socials[0],
  { label: "Instagram", href: "https://www.instagram.com/", card: "/assets/icon-instagram-card.svg" },
  ...socials.slice(1),
];

export type NavLink = {
  label: string;
  href: string;
  /**
   * `false` for a destination the design lists but the site doesn't
   * have yet — it renders in the same style but doesn't navigate. Flip to
   * `true` once /blog exists.
   */
  ready: boolean;
};

/** The links in the nav (Figma 150:10275), beside the square that opens the menu. */
export const compactNavLinks: NavLink[] = [
  { label: "work", href: "/work", ready: true },
  { label: "info", href: "/info", ready: true },
];

/** The five-item list in the Home nav and in the full-screen menu. */
export const navLinks: NavLink[] = [
  { label: "work", href: "/work", ready: true },
  { label: "about hyy", href: "/info", ready: true },
  { label: "blog", href: "/blog", ready: false },
  { label: "playground", href: "/playground", ready: true },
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
 * The loading screen's right-hand line (Figma 273:29203). It types the first
 * of these on and then swaps through the rest in turn, back round to the
 * first.
 */
export const loadingRoles = ["Visual Narrator", "Product Designer", "Brand Designer"];

export type HomeProject = {
  no: string;
  name: string;
  hashtags: string;
  year: string;
  /** The project page it opens, /work/<slug>; the rest have no page yet. */
  slug?: string;
};

/**
 * Home (Figma 283:29567). The bio is split so the studio name can be set on
 * its own; the rest of the copy is read straight off the frame.
 */
export const home = {
  bio: {
    before: "Product Designer & Brand Designer. Founder of ",
    studio: "NINEFIVESEVEN",
    after: ". I mix art with technology — building brands, shaping interfaces and create big world.",
  },
  founded: "ninefive seven",
  services: [
    "product design",
    "logo & branding",
    "Websites & Landing Page",
    "motion design",
    "game design",
    "no-code development",
  ],
  tools: ["figma", "after effect", "framer", "claude code"],
  /** The "Media" list down the left; the email is on Book a call. */
  media: [
    { label: "X", href: "https://x.com/Dehayshj" },
    { label: "behance", href: "https://www.behance.net/" },
    { label: "instagram", href: "https://www.instagram.com/" },
    { label: "telegram", href: "https://t.me/hyydesi" },
    { label: "linkedin", href: "https://www.linkedin.com/" },
  ],
  projects: [
    { no: "01", name: "surfcash", hashtags: "fintech, branding, mobile app", year: "2024", slug: "surfcash" },
    { no: "02", name: "newpay", hashtags: "fintech, branding, mobile app, web design", year: "2025", slug: "newpay-finance" },
    { no: "03", name: "Klever finance", hashtags: "fintech, logo design, web design", year: "2025", slug: "klever" },
    { no: "04", name: "Qash", hashtags: "fintech, branding, web app", year: "2025", slug: "qash" },
    { no: "05", name: "Echo verse", hashtags: "social media, branding, mobile app", year: "2024", slug: "echo-verse" },
    { no: "06", name: "Bewandric", hashtags: "travel, branding, mobile app", year: "2024" },
    { no: "07", name: "laciana", hashtags: "fashion, branding, graphic design", year: "2022" },
    { no: "08", name: "solfeggio", hashtags: "fashion, branding, mobile app", year: "2023" },
  ] satisfies HomeProject[],
};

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

/** Figma 273:29055 — the centre column of the About stage, one entry a paragraph. */
export const about = [
  "Hyydesi Phan is a Product Designer with over three years of experience, specializing in Web3 and digital finance products. Beyond his core role, he works across Brand identity, Web design, Motion design, Basic 3D, Digital Illustration, carrying ideas from first sketch to finished product. He doesn't just design. He also builds real websites, using no-code tools like Framer or AI to turn his designs into live sites. He has worked on more than 60 projects, big and small, from Web3 products on Solana, Ethereum, BRC-20, Arbitrum, and Starknet to brands and businesses outside of blockchain.",
  "He is the founder of 957, a design studio he started with close friends to help startups around the world with design and development. Hyydesi loves bringing technology and art together. He believes technology should feel easy and friendly, so he uses art to make it feel more human.",
];

/**
 * The /info page (Figma 285:30122). Its own header row, and the index of its
 * sections: only the first has been written, so the rest are listed but not
 * yet reachable — flip `ready` as each one lands.
 */
export const info = {
  links: [
    { label: "home", href: "/" },
    { label: "work", href: "/work" },
    { label: "playground", href: "/playground" },
    { label: "contact", href: "/#contact" },
  ],
  sections: [
    { label: "about hyy", ready: true },
    { label: "experiences", ready: false },
    { label: "skills", ready: false },
    { label: "tools use", ready: false },
    { label: "when not in figma", ready: false },
  ],
};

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
