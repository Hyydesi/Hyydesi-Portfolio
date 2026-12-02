import type { Metadata } from "next";
import { Noto_Serif, Schoolbell } from "next/font/google";
import localFont from "next/font/local";
import { INTRO_SEEN_SCRIPT } from "@/components/introSeen";
import { SiteChrome } from "@/components/SiteChrome";
import { site } from "@/data/site";
import "./globals.css";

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

// Dinh Tuong (OFL, github.com/alexduonguiux-hub/DinhTuong-Typeface), a
// variable 400–800 face drawn for Vietnamese: the name on /info's opening
// screen (NameMorph), its marks sitting right on the capitals.
const dinhTuong = localFont({
  src: "../fonts/dinh-tuong.woff2",
  weight: "400 800",
  variable: "--font-dinh-tuong",
  display: "swap",
});

// The site's text face, Unica77 — set in Unica77 LL in Figma, and standing in
// for the Inter Figma sets its small UI labels in (nav, contact, Close). Only
// its regular cut is to hand, so its bold is the Polestar cut of Unica77 the
// headlines use: anything set semibold or heavier takes that, anything
// lighter the regular, and nothing is ever thickened by the browser.
const unica = localFont({
  src: [
    { path: "../fonts/unica77-ll.woff2", weight: "400", style: "normal" },
    { path: "../fonts/polestar-unica77-tt.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-unica",
  display: "swap",
  // Unica77 LL's own line is exactly as tall as its em, so text left at a
  // `normal` line height sat on rows packed tight together. A line gap the
  // size of a third of the em (split above and below each line) gives it the
  // room Inter's had and a little more; the bold cut is given the same, so
  // the two set on the same rows. Explicit line heights are unaffected.
  declarations: [{ prop: "line-gap-override", value: "32%" }],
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
      className={`${notoSerif.variable} ${schoolbell.variable} ${polestar.variable} ${unica.variable} ${dinhTuong.variable}`}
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
