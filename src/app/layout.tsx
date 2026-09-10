import type { Metadata } from "next";
import { Archivo, Inter, JetBrains_Mono, Noto_Serif, Schoolbell } from "next/font/google";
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

// Permanent stand-in for the Figma design's licensed "1FTV Akira Expanded" —
// see the .font-display rule in globals.css.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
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
      className={`${inter.variable} ${jetbrains.variable} ${notoSerif.variable} ${schoolbell.variable} ${archivo.variable}`}
    >
      <body className="bg-canvas font-mono antialiased">
        <SiteChrome />
        <div className="w-full">{children}</div>
      </body>
    </html>
  );
}
