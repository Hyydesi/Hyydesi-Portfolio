import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Noto_Serif, Schoolbell } from "next/font/google";
import localFont from "next/font/local";
import { INTRO_SEEN_SCRIPT } from "@/components/introSeen";
import { SiteChrome } from "@/components/SiteChrome";
import { site } from "@/data/site";
import "./globals.css";

// Small UI labels (nav, contact, Close) are set in Inter Semi Bold in Figma.
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

const notoSerif = Noto_Serif({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-noto-serif",
  display: "swap",
});

const schoolbell = Schoolbell({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-schoolbell",
  display: "swap",
});

// The design's headline face — see the .font-display rule in globals.css.
const polestar = localFont({
  // woff2 alone: every browser the site supports reads it, and listing the
  // woff too had both files preloaded on every page.
  src: "../fonts/polestar-unica77-tt.woff2",
  variable: "--font-polestar",
  display: "swap",
});

// The text face on the About stage — set in Unica77 LL in Figma.
const unica = localFont({
  src: "../fonts/unica77-ll.woff2",
  variable: "--font-unica",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Hyydesi Phan — Product Designer",
  description: site.intro,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // The font variables must live on <html>: Tailwind's @theme defines
  // --font-mono / --font-serif on :root, and a var() reference that resolves
  // nowhere turns the whole custom property invalid.
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrains.variable} ${notoSerif.variable} ${schoolbell.variable} ${polestar.variable} ${unica.variable}`}
      // The <head> script may mark <html> before React gets to it.
      suppressHydrationWarning
    >
      <head>
        {/* Settles before the first paint whether this load gets the intro. */}
        <script dangerouslySetInnerHTML={{ __html: INTRO_SEEN_SCRIPT }} />
      </head>
      <body className="bg-canvas font-mono antialiased">
        <SiteChrome />
        <div className="w-full">{children}</div>
      </body>
    </html>
  );
}
