/**
 * Figma 183:14436 — /work.
 *
 * Each project is one flattened 2× thumbnail rather than the stack of mockup
 * layers Figma builds it from: the artwork is static, so compositing it once
 * beats shipping a dozen overlapping plates and re-stacking them in the DOM.
 */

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
  /** The card's chip row (Figma 380:27147); the year closes it. */
  tags: string[];
  /** A clip the card plays over its thumbnail while it is hovered. */
  hoverVideo?: string;
  /**
   * A hover clip framed like `thumbTall` rather than the card — the same
   * picture, moving — so it rides the parallax with it and lands on it exactly.
   */
  hoverVideoTall?: string;
  /** A lighter cut of whichever hover clip it has, for phones (LoopVideo's `small`). */
  hoverVideoSmall?: string;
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
    tags: ["Product Design", "Mobile App", "Finance", "Blockchain"],
    hoverVideo: "/assets/works/echo/main-feature.mp4",
    hoverVideoSmall: "/assets/works/echo/main-feature-small.mp4",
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
    tags: ["Product Design", "Mobile App", "Finance", "Blockchain"],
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
    tags: ["Product Design", "Web App", "Finance", "Blockchain"],
    // The dashboard filling the laptop's screen, set into the still at its
    // scale so only the screen changes.
    hoverVideoTall: "/assets/works/qash/hover.mp4",
    hoverVideoSmall: "/assets/works/qash/hover-sm.mp4",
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
    tags: ["Branding", "Website", "Finance", "Blockchain"],
    // Ten and a half seconds of the site recording the case study's Studio
    // Display plays, from just after the click on System (27.7s in) through
    // its pages, set into this still's screen at its full width, so the
    // display stays put and only the page on it moves.
    hoverVideoTall: "/assets/works/klever/hover.mp4",
    hoverVideoSmall: "/assets/works/klever/hover-sm.mp4",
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
    tags: ["Product Design", "Branding", "Mobile App", "Website", "Card Design", "Blockchain"],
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
  { label: "Product design", href: "/work/product-design", ready: true },
  { label: "Logo design", href: "/work/logo-design", ready: true },
  { label: "Motion design", href: "/work/motion-design", ready: true },
  { label: "Illustration", href: "/work/illustration", ready: true },
];

/**
 * /work/product-design (Figma 646:45803): a plate per flow, two across. A
 * moving plate's picture is one H.264 clip of the whole plate, its #f8f8f8
 * ground painted in, made from the recording by scripts/product-clip.py (which
 * prints the entry to add here) — so it plays on every browser and phone. A
 * still one is a WebP of the whole plate, exported from Figma at 2×.
 */
export type ProductFlow = {
  /** The plate's clip: for wider windows, for phones, and its first frame. */
  video?: { src: string; small: string; poster: string };
  /** Or a still of the whole plate, ground and all, at twice its size. */
  image?: string;
  /**
   * A flow told from its first frame: it waits on its poster until a third of
   * the plate is in view, and plays from the start each time it comes back.
   */
  fromTheTop?: boolean;
  /** A blank plate's name, low on the left. */
  title?: string;
  /** The flow's name and its tags, slid down over the plate's top on hover. */
  label?: { name: string; tags: string[] };
};

const plate = (name: string) => ({
  src: `/assets/works/product/${name}.mp4`,
  small: `/assets/works/product/${name}-sm.mp4`,
  poster: `/assets/works/product/${name}.webp`,
});

export const productFlows: ProductFlow[] = [
  // The clips and the stills (Figma 843:32661 and on) mixed through, mostly
  // a moving plate beside a still one; Surfcash's site and Foxie were
  // swapped by hand.
  // The USDT payment flow (Figma 667:47180 → 667:47309): amount in, swipe, the
  // orange light, a shockwave into Sending, a green one into Sent. Rendered on
  // the plate by scripts/payment-flow (render.py --plate, then cut-plate.sh).
  {
    video: plate("payment-flow"),
    fromTheTop: true,
    label: { name: "Payment flow", tags: ["NewPay", "Mobile app"] },
  },
  {
    image: "/assets/works/product/unifun-token-plate.webp",
    label: { name: "Token detail", tags: ["Unifun", "Web app"] },
  },
  {
    image: "/assets/works/product/esportify-compete-plate.webp",
    label: { name: "Compete page", tags: ["Esportify", "Web app"] },
  },
  // Surfcash's badges (its Motion folder, Badge.mov), at 1.7×; Figma 650:46080.
  {
    video: plate("surfcash-badge"),
    label: { name: "Badge", tags: ["Surfcash", "Mobile app"] },
  },
  // Surfcash's USD* Protected deposit (USD* Protected Flow.mov), at 1.7×;
  // Figma 650:46079.
  {
    video: plate("surfcash-usd-protected"),
    label: { name: "Earning flow", tags: ["Surfcash", "Mobile app"] },
  },
  {
    image: "/assets/works/product/gaian-screens-plate.webp",
    label: { name: "GAIAN screens", tags: ["GAIAN", "Mobile app"] },
  },
  {
    image: "/assets/works/product/xetra-agent-plate.webp",
    label: { name: "Create AI agent", tags: ["Xetra AI", "Web app"] },
  },
  {
    image: "/assets/works/product/foxie-miniapp-plate.webp",
    label: { name: "Telegram miniapp", tags: ["Foxie", "Mobile app"] },
  },
  // Top Hat's perp exchange (localhost build), recorded by
  // scripts/exchange-flow/record.mjs on a white plate (Figma 667:59765):
  // size in, isolated margin, 30x leverage, Buy / Long. Its label follows
  // Figma's "top hat perp" plate (667:47642).
  {
    video: plate("tophat-perp"),
    fromTheTop: true,
    label: { name: "Top hat perp", tags: ["Top hat", "Desktop"] },
  },
  {
    image: "/assets/works/product/token-finder-coins-plate.webp",
    label: { name: "All coins page", tags: ["Token finder", "Web app"] },
  },
  // Surfcash's site (Scene-1.mp4, Figma 650:46071), Jitter's badge painted
  // out of its corner; Figma 650:46088.
  {
    video: plate("surfcash-site"),
    label: { name: "Surfcash website", tags: ["Surfcash", "Website"] },
  },
  // The same exchange at phone size, in a phone on the plate's ground
  // (scripts/exchange-flow/record-mobile.mjs --plate): Trade pushes in the
  // trade screen, the size and leverage sliders drag as liquid glass.
  {
    video: plate("tophat-perp-mobile"),
    fromTheTop: true,
    label: { name: "Top hat perp", tags: ["Top hat", "Mobile app"] },
  },
  {
    image: "/assets/works/product/mecha-loading-plate.webp",
    label: { name: "Loading page", tags: ["Mecha", "Web app"] },
  },
];

/**
 * The rail's three groups on /work. "All" is the first entry of each and is
 * what the design shows selected, so the lists double as their own state.
 */
export const workViews = ["grid", "list"] as const;
export const workYears = ["all", "2026", "2025", "2024"];
export const workDeviceFilters = ["all", "mobile", "desktop"];

/**
 * Figma 309:30319 — the five projects the Home works act scrolls through, one
 * 750×504 plate each under its own title.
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
 * The project page (Figma 209:20780, and 343:51180 at 2560). Only Echo Verse
 * is drawn in full; the others carry what the file already says about them,
 * and every optional field drops its row or block when it is missing.
 */
export type WorkDetail = {
  /** The row pinned across the middle of the hero, left to right. */
  facets: string[];
  /** The heading over the write-up, one entry per line. */
  headline?: string[];
  body: string;
  /** "My Role" under the write-up (Figma 342:42899), where the page has one. */
  role?: string;
  /** Where "View on Behance" goes, where the page has the button. */
  behance?: string;
  /** The product's own site, linked under the write-up as "Visit <name>". */
  site?: string;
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
  /**
   * On a phone, a backdrop whose subject is a wide screen is shown whole
   * rather than covered: `width` as a share of the screen's width (so the
   * subject fills it), centred `top` down the screen — or, with no `top`, set
   * on the screen's foot, for a subject the picture cuts off at its own —
   * over a blurred cover of itself. `x` moves its centre across (50 if not
   * given). `ratio` is its width over its height.
   */
  phoneFit?: { width: number; top?: number; x?: number; ratio: number };
  /** Where a backdrop that is cut to its frame keeps in view (object-position). */
  focus?: string;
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
      body: "Echo Verse is an innovative social networking platform designed for the Web3 era, where users can connect, create, and interact within a decentralized, open environment. Our mission is to redefine the social experience, offering an immersive space where individuals can engage with one another, share unique moments through video, and take part in exciting quests. Echo Verse empowers creators, idols, and fans to build deeper, more meaningful relationships in the digital world, providing a truly next-generation platform across PWA web, Android, and iOS.",
      role: "I am one of the project leads, involved in research, participate in building design system and ideation for both the design and business aspects of the project. I manage the design and internal features, report progress to CTO and related teams, and proactively collaborate with the front-end, back-end, and QA teams regarding in-app features.",
      // The profile for now — swap in the project's own Behance page.
      behance: "https://www.behance.net/hyythe27",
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
      site: "https://qash.finance",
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
    // The MacBook mockup the page's hero shows too, so the plate grows into it.
    hero: "/assets/works/detail/klever-macbook.jpg",
    detail: {
      // Figma 251:27838.
      facets: ["Product Design", "Branding", "2025", "Fintech"],
      headline: ["Unified modular DeFi economy"],
      body: "Klever is an innovative platform designed to transform knowledge management and sharing. It enables users to create, collaborate, and disseminate information easily, enhancing accessibility and engagement through interactive features. By fostering a community-driven environment, Klever empowers individuals and organizations to connect, share insights, and contribute to a collective knowledge base, promoting continuous learning and growth.",
      wordmark: { src: "/assets/works/detail/klever-logo.svg", width: 101.644, height: 32 },
      roles: ["Lead Designer", "Product Designer", "Brand Designer", "Graphic Designer"],
      industries: ["Fintech", "Blockchain"],
      types: ["Visual Identity", "Mobile App", "Landing Page", "Pitchdeck"],
      tools: ["Figma", "Adobe Illustrator", "Adobe After Effect", "Blender"],
      // A MacBook on a dark sofa with Klever's hero on its screen, warped in
      // from the Studio Display shot (klever-bg.jpg) at 2× the photo.
      backdrop: "/assets/works/detail/klever-macbook.jpg",
      // The laptop spans 15–76% of the picture across: at 140% of a phone's
      // width it takes most of the screen with room either side (the hero's
      // drift enlarges it a little more), its middle on the screen's.
      phoneFit: { width: 140, top: 40, x: 56, ratio: 2200 / 1788 },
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
    // The iPhone mockup the page's hero shows too, so the plate grows into it.
    hero: "/assets/works/detail/newpay-iphone.jpg",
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
      // A hand holding an iPhone with NewPay's home screen on it, warped in
      // from Figma's 1243×2688 screen at 2× the photo. Upright, so a wide
      // frame keeps the phone (23–61% down) in view by its focus.
      backdrop: "/assets/works/detail/newpay-iphone.jpg",
      focus: "50% 25%",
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
