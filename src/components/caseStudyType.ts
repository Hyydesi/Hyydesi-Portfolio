import localFont from "next/font/local";

/*
 * The case studies keep the faces they were drawn in, Unica77, while the rest
 * of the site is set in Dinh Tuong. They are loaded here rather than in the
 * root layout, so only a project page fetches them.
 */

// The headline face: Polestar Unica77 TT. woff2 alone: every browser the site
// supports reads it.
const polestar = localFont({
  src: "../fonts/polestar-unica77-tt.woff2",
  variable: "--font-polestar",
  display: "swap",
});

// The text face, Unica77 LL. Only its regular cut is to hand, so its bold is
// the Polestar cut: anything set semibold or heavier takes that, anything
// lighter the regular, and nothing is ever thickened by the browser.
const unica = localFont({
  src: [
    { path: "../fonts/unica77-ll.woff2", weight: "400", style: "normal" },
    { path: "../fonts/polestar-unica77-tt.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-unica",
  display: "swap",
  // Unica77 LL's own line is exactly as tall as its em, so text left at a
  // `normal` line height sat on rows packed tight together. A line gap of a
  // third of the em gives it room; explicit line heights are unaffected.
  declarations: [{ prop: "line-gap-override", value: "32%" }],
});

/**
 * Put on the element wrapping a case study: loads the two faces and points the
 * site's font tokens back at them (see `.case-study-type` in globals.css).
 */
export const CASE_STUDY_TYPE = `${polestar.variable} ${unica.variable} case-study-type`;
