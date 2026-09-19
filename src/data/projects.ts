/**
 * Figma 183:14436 — /work.
 *
 * Each project is one flattened 2× thumbnail rather than the stack of mockup
 * layers Figma builds it from: the artwork is static, so compositing it once
 * beats shipping a dozen overlapping plates and re-stacking them in the DOM.
 *
 * The tag chips are tinted per project rather than per tag — Figma pulls each
 * row's palette out of that project's own artwork, so "Finance" is brown under
 * Echo Verse, royal blue under SurfCash and forest green under Klever. That is
 * why the colour lives on the tag and not in a shared lookup.
 */
export type WorkTag = {
  label: string;
  /** The chip's fill, verbatim from the design. */
  bg: string;
  /** Set where the fill is dark enough that the label and its dot flip white. */
  onDark?: boolean;
};

export type WorkDevice = "mobile" | "desktop";

export type WorkProject = {
  slug: string;
  /** The card's headline, "[NAME] sentence", exactly as the design sets it. */
  title: string;
  blurb: string;
  thumb: string;
  /**
   * The same picture a fifth taller — the head-room Figma's thumbnail frames
   * carry. The card scrolls through it; `thumb` is its middle band.
   */
  thumbTall: string;
  year: string;
  devices: WorkDevice[];
  /**
   * The list view (186:19123) names the same work differently from the cards:
   * a plain project name, the platforms it shipped on, and a looser set of
   * crafts than the card's tag chips.
   */
  listName: string;
  platform: string;
  craft: string[];
  tags: WorkTag[];
  /** The year closes every chip row and is tinted with the rest of it. */
  yearBg: string;
};

/**
 * Figma draws the thumbnail frames a fifth taller than the card's 573×321 slot
 * — head-room the card's parallax travels through. Every asset is flattened to
 * exactly twice those two boxes, so one pair of ratios covers the lot: the
 * scrolling layer takes the tall one at full width with nothing to scale up or
 * crop off the sides, and the list's hover preview takes the still, which is
 * the middle band of the same picture.
 */
export const THUMB = { width: 1146, height: 642 };
export const THUMB_TALL = { width: 1146, height: 771 };

const DARK: WorkTag = { label: "Blockchain", bg: "#444444", onDark: true };

export const workProjects: WorkProject[] = [
  {
    slug: "echo-verse",
    title: "[ECHOVERSE]",
    blurb:
      "Echo Verse is an innovative social networking platform designed for the Web3 era.",
    thumb: "/assets/works/thumb-echo.webp",
    thumbTall: "/assets/works/thumb-echo-tall.webp",
    year: "2024",
    devices: ["mobile"],
    listName: "Echo Verse",
    platform: "Mobile App",
    craft: ["Branding", "Product Design", "Social Media"],
    tags: [
      { label: "Product Design", bg: "rgba(211,179,148,0.4)" },
      { label: "Mobile App", bg: "rgba(255,134,16,0.4)" },
      { label: "Finance", bg: "rgba(138,68,1,0.4)" },
      DARK,
    ],
    yearBg: "rgba(211,179,148,0.4)",
  },
  {
    slug: "surfcash",
    title: "[SURFCASH]",
    blurb: "SurfCash is a mobile app that gives you a dollar balance you can actually use.",
    thumb: "/assets/works/thumb-surfcash.webp",
    thumbTall: "/assets/works/thumb-surfcash-tall.webp",
    year: "2024",
    devices: ["mobile"],
    listName: "SurfCash",
    platform: "Mobile App / Website",
    craft: ["Branding", "Product Design", "Finance"],
    tags: [
      { label: "Product Design", bg: "rgba(255,255,255,0.4)" },
      { label: "Mobile App", bg: "rgba(51,92,255,0.4)" },
      { label: "Finance", bg: "#335cff", onDark: true },
      DARK,
    ],
    yearBg: "#d7d7d7",
  },
  {
    slug: "qash",
    title: "[QASH]",
    blurb:
      "Qash is a business banking platform for crypto companies. It unifies payment, receive, earn, spend and banking\u2026",
    thumb: "/assets/works/thumb-qash.webp",
    thumbTall: "/assets/works/thumb-qash-tall.webp",
    year: "2025",
    devices: ["desktop"],
    listName: "Qash",
    platform: "Web App / Website",
    craft: ["Branding", "Product Design", "Motion", "Finance"],
    tags: [
      { label: "Product Design", bg: "#c7c5ff" },
      { label: "Web App", bg: "rgba(51,92,255,0.4)" },
      { label: "Finance", bg: "#3392ff", onDark: true },
      DARK,
    ],
    yearBg: "#d7d7d7",
  },
  {
    slug: "klever",
    title: "[KLEVER]",
    blurb:
      "Klever is a modular tool that streamlines the development of decentralized finance (DeFi) applications.",
    thumb: "/assets/works/thumb-klever.webp",
    thumbTall: "/assets/works/thumb-klever-tall.webp",
    year: "2025",
    devices: ["desktop"],
    listName: "Klever",
    platform: "Website",
    craft: ["Branding", "Motion", "3D", "Finance"],
    tags: [
      { label: "Branding", bg: "#ffffff" },
      { label: "Website", bg: "#7aff4b" },
      { label: "Finance", bg: "#00813c", onDark: true },
      DARK,
    ],
    yearBg: "#d7d7d7",
  },
  {
    slug: "newpay-finance",
    title: "[NEWPAY]",
    blurb:
      "The USDT Card for the Web3 World USDT-powered virtual/physical card for Web3\u2014spend crypto globally",
    thumb: "/assets/works/thumb-newpay.webp",
    thumbTall: "/assets/works/thumb-newpay-tall.webp",
    year: "2025",
    devices: ["mobile", "desktop"],
    listName: "NewPay",
    platform: "Mobile App / Website",
    craft: ["Branding", "Product Design", "Motion", "Card design", "Finance"],
    tags: [
      { label: "Product Design", bg: "#fee7c7" },
      { label: "Branding", bg: "#fca52e" },
      { label: "Mobile App", bg: "#f2390a", onDark: true },
      { label: "Website", bg: "#fee7c7" },
      { label: "Card Design", bg: "#fca52e" },
      DARK,
    ],
    yearBg: "#e4d8cb",
  },
];

/**
 * The row across the top of the work pages (Figma 218:21417). It is not a
 * filter over one list: each service is its own page, drawn as its own frame
 * with its own left-hand rail — case studies filter by view/year/device, logos
 * by industry/year — so the row navigates rather than narrows, and the page
 * that owns a service is the one that shows it as the navy pill.
 *
 * The one that isn't built yet reads the same but doesn't go anywhere, the
 * same way the nav handles a destination the site doesn't have (see Nav).
 */
export type WorkService = { label: string; href: string; ready: boolean };

export const workServices: WorkService[] = [
  { label: "Case study", href: "/work", ready: true },
  { label: "Product design", href: "/work/product-design", ready: false },
  { label: "Logo design", href: "/work/logo-design", ready: true },
  { label: "Motion design", href: "/work/motion-design", ready: true },
  { label: "Illustration", href: "/work/illustration", ready: true },
];

/**
 * The rail's three groups on /work. "All" is the first entry of each and is
 * what the design shows selected, so the lists double as their own state.
 */
export const workViews = ["grid", "list"] as const;
export const workYears = ["all", "2026", "2025", "2024"];
export const workDeviceFilters = ["all", "mobile", "desktop"];

/**
 * Figma 171:13157 — the diagonal cascade the brackets open onto on Home.
 *
 * Each card is one flattened image rather than the stack of plates Figma
 * builds it from: the artwork is static, so compositing it once beats
 * shipping three overlapping layers and re-stacking them in the DOM.
 *
 * `x`/`y` are the card's top-left on the 1440×750 stage and `w` its width,
 * all as percentages, so the cascade holds its diagonal at any viewport.
 */
export type WorkCard = { label: string; src: string; x: number; y: number; w: number };

export const workCards: WorkCard[] = [
  // The lead card is the one place `src` goes unused: the run and the plate it
  // opens into are the same photograph, so WorksReveal holds the plate's own
  // picture here and pulls back out of it rather than swapping pictures.
  { label: "{Echo-2024}", src: "/assets/works/card-echo.webp", x: 20.764, y: 14.667, w: 19.34 },
  { label: "{SurfCash-2024}", src: "/assets/works/card-surfcash.webp", x: 30.347, y: 22.667, w: 19.34 },
  { label: "{NewPay-2025}", src: "/assets/works/card-newpay.webp", x: 41.458, y: 31.6, w: 19.444 },
  { label: "{Qash-2025}", src: "/assets/works/card-qash.webp", x: 51.25, y: 39.6, w: 19.34 },
  { label: "{Klever-2025}", src: "/assets/works/card-klever.webp", x: 60, y: 46.533, w: 19.236 },
];

/**
 * Figma 175:10187 → 184:18746 — the five projects the Home works act scrolls
 * through, one 750×420 plate each under its own title.
 *
 * `title` is how the plate names the project and `name` how the notes column
 * and the roll call do; Figma sets them differently ("Klever finance" over the
 * plate, "Klever Finance" in the list), so both are spelled out rather than
 * derived.
 */
export type WorkStory = {
  /** The project page it opens onto, /work/<slug> — the same slugs /work uses. */
  slug: string;
  name: string;
  title: string;
  year: string;
  roles: string[];
  about: string;
  hero: string;
  detail: WorkDetail;
};

/**
 * The project page (Figma 209:20780). Only Echo Verse is drawn in full; the
 * others carry what the file already says about them, and every optional field
 * drops its row or block when it is missing.
 */
export type WorkDetail = {
  /** The row pinned across the middle of the hero, left to right. */
  facets: string[];
  /** The heading over the write-up, one entry per line. */
  headline?: string[];
  body: string;
  /** The app's own mark, set beside its name above the heading. */
  logo?: string;
  /**
   * A mark that already spells the name out, set on its own in place of the
   * logo and name. Sized by its height; the width follows.
   */
  wordmark?: { src: string; width: number; height: number };
  /** The page's own spelling of the name, where it is longer than `name`. */
  fullName?: string;
  /** The page's roles, where they read differently from the Home notes. */
  roles?: string[];
  industries?: string[];
  types?: string[];
  tools?: string[];
  /**
   * The hero as Figma layers it — the photograph behind and the device in
   * front. Without them the hero falls back to the plate's flattened picture.
   */
  backdrop?: string;
  mockup?: { src: string; width: number; height: number };
};

export const workStories: WorkStory[] = [
  {
    slug: "echo-verse",
    name: "Echo Verse",
    title: "Echo Verse",
    year: "2024",
    roles: ["Product Designer", "Design Direction", "UI Motion"],
    about:
      "Echo Verse is a next-generation social networking platform designed specifically for the Web3 era, where users can connect, create, and interact in an open, decentralized environment.",
    hero: "/assets/works/hero-echo.webp",
    detail: {
      facets: ["Product Design", "Mobile App", "2024", "Social Media"],
      headline: ["Redefining Connections", "Welcome to the Web3 Friend Zone!"],
      body: "Echo Verse is a next-generation social networking platform designed specifically for the Web3 era, where users can connect, create, and interact in an open, decentralized environment. With Echo Verse, users can go beyond traditional interactions, sharing experiences through video, participating in engaging quests, and even fostering closer connections between idols and their fans.",
      logo: "/assets/works/detail/echo-logo.png",
      industries: ["Social Media", "Blockchain"],
      types: ["Product Design", "Visual Identity", "Mobile App"],
      tools: ["Figma", "Adobe After Effect", "Rive"],
      backdrop: "/assets/works/detail/echo-bg.jpg",
      mockup: { src: "/assets/works/detail/echo-mockup.png", width: 1809, height: 1231 },
    },
  },
  {
    slug: "qash",
    name: "Qash",
    title: "Qash",
    year: "2025",
    roles: ["Product Designer", "Design Direction", "Graphic Designer", "Motion Designer"],
    about:
      "Qash is a business banking platform for crypto companies. It unifies payment, receive, earn, spend and banking access into a single self-custodial platform and replacing the fragmented toolchain of multisig wallets, centralized exchanges, spreadsheets, banking apps that crypto companies currently rely on.",
    hero: "/assets/works/hero-qash.webp",
    detail: {
      // Figma 250:27349.
      facets: ["Product Design", "Web App", "2025", "Fintech"],
      headline: ["Stable coins banking for the next", "billion companies"],
      body: "Qash is a business banking platform for crypto companies. It unifies payment, receive, earn, spend and banking access into a single self-custodial platform and replacing the fragmented toolchain of multisig wallets, centralized exchanges, spreadsheets, banking apps that crypto companies currently rely on.",
      wordmark: { src: "/assets/works/detail/qash-logo.svg", width: 87, height: 32.225 },
      fullName: "Qash Finance",
      roles: ["Product Designer", "Design Direction", "Graphic Designer", "UI Motion"],
      industries: ["Fintech", "Blockchain"],
      types: ["Product Design", "Visual Identity", "Web App", "Landing Page"],
      tools: ["Figma", "Adobe After Effect", "Adobe Premiere Pro", "Capcut PC"],
      backdrop: "/assets/works/detail/qash-bg.jpg",
    },
  },
  {
    slug: "surfcash",
    name: "SurfCash",
    title: "SurfCash",
    year: "2024",
    roles: [
      "Lead Designer",
      "Product Designer",
      "Brand Designer",
      "Graphic Designer",
      "Motion Designer",
    ],
    about:
      "SurfCash is a mobile app that gives you a dollar balance you can actually use. Open it, scan a QR code at any local merchant, and pay in about ten seconds. The shop receives their own currency; your balance is debited in dollars. No local bank account, no foreign card roulette.",
    hero: "/assets/works/hero-surfcash.webp",
    detail: {
      // Figma 250:27586.
      facets: ["Product Design", "Mobile App", "2024", "Fintech"],
      headline: ["SurfCash: Pay local QR codes", "without a local bank account"],
      body: "SurfCash is a mobile app that gives you a dollar balance you can actually use. Open it, scan a QR code at any local merchant, and pay in about ten seconds. The shop receives their own currency; your balance is debited in dollars. No local bank account, no foreign card roulette.",
      wordmark: { src: "/assets/works/detail/surfcash-logo.svg", width: 140.02, height: 32 },
      roles: ["Lead Designer", "Product Designer", "Brand Designer", "Graphic Designer", "UI Motion"],
      industries: ["Fintech", "Blockchain"],
      types: ["Product Design", "Visual Identity", "Mobile App", "Landing Page", "Pitchdeck"],
      tools: ["Figma", "Claude Code", "Adobe After Effect", "Adobe Premiere Pro", "Capcut PC"],
      // The backdrop and the hand holding the phone, flattened at Figma's placing.
      backdrop: "/assets/works/detail/surfcash-bg.jpg",
    },
  },
  {
    slug: "klever",
    name: "Klever Finance",
    title: "Klever finance",
    year: "2025",
    roles: ["Lead Designer", "Web Designer", "Brand Designer", "Graphic Designer"],
    about:
      "Klever is a modular tool that streamlines the development of decentralized finance (DeFi) applications.",
    hero: "/assets/works/hero-klever.webp",
    detail: {
      // Figma 251:27838.
      facets: ["Product Design", "Branding", "2025", "Fintech"],
      headline: ["Unified modular DeFi economy"],
      body: "Klever is an innovative platform designed to transform knowledge management and sharing. It enables users to create, collaborate, and disseminate information easily, enhancing accessibility and engagement through interactive features. By fostering a community-driven environment, Klever empowers individuals and organizations to connect, share insights, and contribute to a collective knowledge base, promoting continuous learning and growth.",
      wordmark: { src: "/assets/works/detail/klever-logo.svg", width: 101.644, height: 32 },
      roles: ["Lead Designer", "Product Designer", "Brand Designer", "Graphic Designer"],
      industries: ["Fintech", "Blockchain"],
      types: ["Visual Identity", "Mobile App", "Landing Page", "Pitchdeck"],
      tools: ["Figma", "Adobe After Effect", "Adobe Illustrator"],
      // The backdrop, the Studio Display and its screen, flattened at Figma's placing.
      backdrop: "/assets/works/detail/klever-bg.jpg",
    },
  },
  {
    slug: "newpay-finance",
    name: "NewPay",
    title: "NewPay",
    year: "2025",
    roles: [
      "Lead Designer",
      "Product Designer",
      "Brand Designer",
      "Graphic Designer",
      "Motion Designer",
    ],
    about:
      "NewPay is the USDT Card for the Web3 World USDT-powered virtual/physical card for Web3\u2014spend crypto globally.",
    hero: "/assets/works/hero-newpay.webp",
    detail: {
      // Figma 251:28028.
      facets: ["Product Design", "Mobile App", "2025", "Fintech"],
      headline: ["Turning digital assets into real-", "world spending"],
      body: "NewPay is the USDT card for Web3 World USDT, powered virtual/physical card for Web3 spend crypto globally. NewPay isn’t just building another payment channel — it’s creating a simpler, more direct, and more controlled way to use digital assets. USDT is no longer locked inside exchanges — it moves into daily spending, subscriptions, and global payments with ease.",
      // 34 tall: the file's shadow under the 32 mark.
      wordmark: { src: "/assets/works/detail/newpay-logo.svg", width: 155.833, height: 34 },
      industries: ["Fintech", "Blockchain"],
      types: [
        "Product Design",
        "Visual Identity",
        "Mobile App",
        "Website",
        "Visa/MasterCard Design",
        "Pitchdeck",
      ],
      tools: ["Figma", "Adobe After Effect", "Adobe Illustrator", "Jitter", "CapCut PC"],
      // The backdrop, the phone and the cards on its screen, as Figma renders them at 2×.
      backdrop: "/assets/works/detail/newpay-bg.jpg",
    },
  },
];

/**
 * The plate's own size. Figma draws the showcase artwork a fifth taller than
 * the 750×420 the card shows, which is the room the parallax travels through.
 */
export const HERO = { width: 1500, height: 1010 };

/** The roll call down the right edge (Figma 173:9337). */
export const workNames = [
  "Echo Verse",
  "Qash",
  "SurfCash",
  "Klever Finance",
  "NewPay",
  "G-Club",
  "Gear Runner",
  "Scaffold Stylus",
];

/** Timeline entries behind the /short screen. */
export type ShortEntry = {
  name: string;
  year: string;
  industry: string;
  client: string;
  avatar: string;
  shots: string[];
};

export const shortEntries: ShortEntry[] = [
  {
    name: "NAZVO",
    year: "2023",
    industry: "Blockchain",
    client: "esol labs",
    avatar: "/assets/avatar-nazvo.svg",
    shots: [
      "/assets/nazvo.png",
      "/assets/newpay.png",
      "/assets/echoverse.png",
      "/assets/qash.png",
    ],
  },
];

export const shortYears = ["2022", "2023", "2024", "2025", "2026"];
