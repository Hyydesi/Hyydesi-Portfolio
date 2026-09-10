# Hyydesi Portfolio

Next.js implementation of the **Portfolio** section of
[Hyydesi 2026](https://www.figma.com/design/uEnXPRDJM96iInwZSI9o86/Hyydesi-2026?node-id=73-4452)
(Figma node `73:4452`).

```bash
npm install
npm run dev     # http://localhost:3000
```

## Screens

| Figma frame | Where it lives |
| --- | --- |
| `Home` (143:8968) | `src/components/sections/HeroSection.tsx` |
| `1` (72:3660) | `src/components/sections/IntroSection.tsx` |
| `2` (56:1283) | `src/components/sections/SkillsSection.tsx` |
| `3` (72:3717) | `src/components/sections/KeyProjectsSection.tsx` |
| `Footer` (72:4260) | `src/components/sections/FooterSection.tsx` |
| `Menu` (143:9177) | `src/components/MenuOverlay.tsx` |
| `Work` (73:4505) | `src/app/work/page.tsx` + `src/components/WorkGrid.tsx` |
| `Short` (73:4453) | `src/app/short/page.tsx` + `src/components/ShortViewer.tsx` |

The first five frames are the scroll sections of `/`. `Menu` is a full-screen
overlay opened from the nav hamburger on every route.

## Shared chrome

`src/components/SiteChrome.tsx` mounts on every page:

- **`Nav`** — pinned and transparent, with two states driven by scroll
  position. The row carries the vertical wordmark, the HCMC clock, the role
  line, the language pair and the audio-lines mark; `justify-between` splits
  the space after the first group into the three equal gaps the design uses.
  At rest (`150:10274`) the right-hand end is the five-item list under a *Menu*
  label; past 80px it collapses (`150:10275`) to a single *work* link beside
  the hamburger, and the wordmark crossfades from navy to graphite. Both
  right-hand blocks are stacked in the same corner and crossfade, so the swap
  reads as one movement. Below `sm` the middle of the row drops out — the
  overlay carries the same information.
- **`MenuOverlay`** — light full-screen menu that slides up over the page and
  closes on `Esc` or *Close*. Items rest in `faint` grey; the current route and
  the hovered item take the navy block that hugs their text. While parked below
  the fold it is `inert`, so its links stay out of the tab order.
- **`ScrollRail`** — the 15px navy strip on the right edge with the 187px sand
  thumb. It replaces the native scrollbar (hidden via `.no-scrollbar`), so page
  content is laid out at `calc(100% - 15px)` exactly as the 1425px Figma frames.

`BottomBar` (the "let's talk" + socials strip) is pinned to the viewport on
`/short` at `lg` and up, and falls back to a normal end-of-page footer on
narrower screens, on `/work`, and on `/` — the redesigned Home frame carries no
pinned strip, since the nav now holds the contact address.

## Design tokens

Figma variables map to Tailwind theme colors in `src/app/globals.css`:

| Figma | Token | Value |
| --- | --- | --- |
| `Black` | `ink` | `#171717` |
| `BLACK` | `graphite` | `#353535` |
| `GREY` | `grey` | `#969696` |
| `SAND` | `sand` | `#D3B394` |
| `Line` | `line` | `#ECECEC` |
| `LIGHT GREY` | `canvas` | `#F0F0F0` |
| `NAVY` | `navy` | `#321AE0` |
| `text/strong` | `strong` | `#1C1C1C` |
| `text/muted` | `muted` | `#5D5D5D` |
| `text/faint` | `faint` | `#C1C1C1` |

## Fonts

| Role | Class | Face |
| --- | --- | --- |
| Nav / menu labels | `font-sans` | Inter |
| Mono captions | `font-mono` | JetBrains Mono |
| Name, project titles | `font-serif` | Noto Serif |
| Handwritten copy | `font-hand` | Schoolbell |
| Menu headings | `font-display` | Archivo (stand-in for Akira) |
| Hero wordmark | `font-sans` bold | Inter Variable |

The Figma file sets headlines in **1FTV Akira Expanded — Super Bold**, a
licensed font that isn't available to ship. `font-display` renders Archivo at
`wdth 125` / weight 900 instead, which is why some headlines sit on one line
where Figma wraps them onto two.

## Content

All copy, links and project data live in `src/data/`. Swap `projects.ts` and
`site.ts` rather than editing components. Images exported from Figma are in
`public/assets/`.

## The lettering

`src/components/CreatedToCreate.tsx` renders "I was created to create" from
`src/data/lettering.ts`, which holds the 32 marker strokes of Figma
`156:14035` — one vector per stroke, and Figma's layer order `Vector 541`
through `Vector 572` is the order they were drawn. That order is observed, so
the write-on follows the real hand rather than a guess.

Each stroke carries three things: `d`, the ink; `pen`, the path the marker
travelled through it; and `penWidth`, the ink's thickness. The pen paths are
not in the Figma file — they were recovered per stroke by walking a geodesic
distance field from one end of the shape and taking the weighted centroid of
each distance band. (Morphological thinning was tried first and produced
hairballs: a ragged marker edge sprouts a skeleton spur at every bump.)

Animated, each stroke gets its own mask holding the pen path grown with
`stroke-dashoffset`, plus the stroke's own shape fading in over the last
moment to fill corners the pen sweeps past. A mask belongs to one stroke and
is only applied to that stroke, so the pen can be stroked far wider than the
ink without bleeding onto a neighbour. Retime everything from `writeTiming`.

Two notes on weight. Figma's export traces every ragged edge at four decimals
and runs to 1.8MB; the paths here are flattened to polylines and simplified to
a 0.55 unit tolerance — under half a pixel at display size — which brings the
set to 64KB while the total ink area changes by 0.05%. And because the ink is
still ~50KB, the animated form defines each shape once and `<use>`s it for both
mask and fill, while `animated={false}` collapses all 32 strokes into a single
path. The home hero uses the static form: the loading screen has just drawn
the lettering, and drawing it again as that screen lifts would undercut it.

## The loading screen

`src/components/LoadingScreen.tsx` (Figma `156:13468`) writes the lettering on
while a counter runs to 100, then hands over to the home page rather than
cutting: the lettering settles from `introScale` to rest — the "100% down to
90%" — the byline and counter fade, the backdrop clears, and the home
composition eases in underneath, staggered by `--intro-delay`.

The handover works because both screens place the lettering from the same
`--lettering-*` box in `globals.css`, on a 1440/750 stage anchored to the top
of the viewport, so the copy being handed over sits exactly where the copy
taking over already is — measured identical to the pixel at 1440x750. Resize
the home lettering from those four values and the intro follows.

While the intro is up, `data-intro="playing"` on `<html>` holds the rest of the
page back; everything carrying `.intro-fade` starts hidden and eases in when it
clears. The attribute is set from an effect, not rendered, so the
server-rendered page is the finished one and a repeat visit needs no
JavaScript to look right.

It plays once per browser session — `sessionStorage`, guarded, since a
locked-down browser throws and failing to remember only means it plays again.

## The wordmark

`HYYDESI PHAN` is Inter Variable Bold (Figma `143:8971`), and a weight crest
travels across it on a loop — `src/components/Wordmark.tsx`.

Each character carries its own weight, so at any moment some are heavy and
others light. Inter is 7.5% wider at 900 than at 200, which left alone would
pump the line's width; instead the whole wave is nudged up or down by a single
offset each frame, found by bisection, so the widths still add up to what the
line measures at the design weight. Nothing is scaled or distorted — only the
weights move, and they move by whatever it takes to hold the sum. Measured over
90 frames the width varies by 0.04px in 1393, and the right edge with it.

Every character is measured at each step of the axis once on mount, after
`document.fonts.ready`: how much a glyph widens with weight depends on the
glyph, so a correction computed from an average would drift. The crest swings
between `WAVE_MIN` and `WAVE_MAX`, both kept inside the axis limits so the
balancing offset has room — let the wave use the full axis and the offset
pushes half the line into the limits, flattening the crest.

The size is derived from the width rather than copied from Figma — web Inter
Bold sets narrower than Figma's rendering at the same size, so 198px came out
139px short of the 1408 the design asks for. `13.259cqw` is what actually spans
it.

## The audio-lines mark

`src/components/AudioLines.tsx` is the reference component ported off Motion,
which this project does not carry. The original morphs each bar's `d` between
two vertical lines that share a centre, which is a scale on the Y axis, so the
CSS in `globals.css` scales instead — the factors are the ratios of those two
lengths and the durations are the reference's own — 1.5s, 1s, 0.8s and 1.5s,
deliberately not multiples of one another, so the bars drift out of step and
the figure never repeats on a short loop. The outer two bars never move. The
reference waits for a hover; this runs continuously, since it reads as a sound
indicator rather than a control.

## Scattered notes

`src/components/ScatterNotes.tsx` dots clusters of small mono labels around the
hero. The cycle follows the reference recording: characters fill in left to
right, hold, then clear away left to right *from the front* — and the text does
not slide over to close the gap, because every character keeps its slot for the
whole cycle and is only shown or hidden. Whichever character is being added or
taken away is held lighter than the rest. Within a cluster the lines advance by
the same fraction rather than the same number of characters, so a long line and
a short one start and finish together.

Everything on the stage that is not the artwork — the wordmark, the bio, the
notes — is sized in `cqw` rather than pixels. The gaps these sit in are
percentages of the frame, so fixed pixels would stay put while the gap narrowed
and the text would run under the artwork; in `cqw` the geometry is identical at
every width, at the cost of small type on a narrow desktop (the notes are 11px
at 1440 and 7.7px at 1024).

Copy and placement live in `scatterClusters` in `src/data/site.ts`. Ten
clusters sit in three lanes — the column left of the face, the channel between
the lettering and the birthday photo, and the open band under the lettering. The
coordinates are percentages of the 1440x750 frame and sit in the gaps the
artwork leaves; the gap on the left is 146px and the one between the lettering
and the birthday photo is 138px, which at this size and tracking is about
sixteen characters. They drop out below `lg`, where the hero stacks in flow and
there are no gaps to sit in.

## Not-yet-built destinations

The Home nav and the menu both list five destinations. `/blog` and
`/playground` have no page yet, so `navLinks` in `src/data/site.ts` marks them
`ready: false` — they render in the design's style but don't navigate. Flip the
flag once those routes exist.
