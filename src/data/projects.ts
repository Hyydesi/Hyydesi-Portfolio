export type Project = {
  slug: string;
  title: string;
  tags: string[];
  /** Which /work filter tab the project belongs to. */
  category: string;
  /** Rendering strategy for the 684×450 thumbnail. */
  thumb:
    | { kind: "image"; src: string; objectPosition?: string }
    | { kind: "video"; src: string; objectPosition?: string }
    | { kind: "inset"; src: string; background: string }
    | { kind: "inset-video"; src: string; background: string }
    // Hosted on Vimeo rather than shipped as a file — `id` is the numeric id
    // from the vimeo.com/<id> share URL.
    | { kind: "vimeo"; id: string };
};

export const projects: Project[] = [
  {
    slug: "qash",
    title: "Qash",
    tags: ["Brand identity", "blockchain", "Payment product"],
    category: "Projects",
    thumb: { kind: "inset-video", src: "/videos/qash-scene.mp4", background: "#066eff" },
  },
  {
    slug: "surfcash",
    title: "SurfCash",
    tags: ["Brand identity", "defi blockchain", "finance"],
    category: "Projects",
    thumb: { kind: "video", src: "/videos/surfcash-scene.mp4" },
  },
  {
    slug: "klever",
    title: "Klever",
    tags: ["Brand identity", "blockchain", "wallet product"],
    category: "Projects",
    thumb: { kind: "vimeo", id: "1220387401" },
  },
  {
    slug: "echo-verse",
    title: "ECHO VERSE",
    tags: ["Brand identity", "blockchain", "social media product"],
    category: "Projects",
    thumb: { kind: "video", src: "/videos/echoverse-scene.mp4" },
  },
  {
    slug: "newpay-finance",
    title: "Newpay finance",
    tags: ["Brand identity", "defi blockchain", "finance"],
    category: "Projects",
    // Source is a near-square screenshot; bias the cover-crop toward the top
    // so the status bar and balance card stay in frame instead of the phone's
    // bottom action buttons.
    thumb: { kind: "image", src: "/assets/newpay.png", objectPosition: "50% 12%" },
  },
];

export const workFilters = [
  "Projects",
  "graphics",
  "motion video",
  "painting",
  "photo",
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
