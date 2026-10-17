import Image from "next/image";
import Link from "next/link";
import { PaperCard } from "@/components/PaperCard";
import { PixelReveal } from "@/components/PixelReveal";
import { ResumeButton } from "@/components/ResumeButton";
import { RevealText } from "@/components/Reveal";
import { HackyLink } from "@/components/ScrambleText";
import { TypeOn } from "@/components/TypeOn";
import { TypeOnEnter } from "@/components/TypeOnEnter";
import { InfoExperiences } from "@/components/sections/InfoExperiences";
import { InfoSections } from "@/components/sections/InfoSections";
import { InfoSkills } from "@/components/sections/InfoSkills";
import { InfoTools } from "@/components/sections/InfoTools";
import { about, experiencesIntro, info, site } from "@/data/site";

/**
 * /info (Figma 319:12050): the name set large in the corner, the section index
 * under it, the open section across the middle, and a navy strip at the very
 * edge with the name running down it. The first section is the portrait card
 * with the About copy to its right; the second, the work history; the third,
 * the skills; the fourth, the tools.
 *
 * On arrival the headings come in with the block reveal the rest of the site
 * uses, the copy types itself on, and a beat later the card arrives square by
 * square from its top edge down.
 *
 * The page draws its own header — the name and a row of links — so the site
 * nav is left off it (see SiteChrome).
 *
 * Like the home stage, across the width everything is a share of the 1440
 * frame and type is in `cqw`. Down the height the page fills the window: the
 * top of it is placed from the top, the lettering at the foot from the
 * bottom, and the strip runs the full height.
 *
 * Below `lg` it stacks in flow.
 */

/** Figma sets the display lines at 80 with -3.2 tracking. */
const DISPLAY = "font-display text-[56px] tracking-[-0.04em] lg:text-[5.556cqw]";
const SMALL = "font-sans text-[14px] leading-normal font-bold uppercase lg:text-[0.972cqw]";

/**
 * The entrance's beats, in ms after the page is clear. The page takes its time
 * over them: the headings' bars run half as slow again as elsewhere on the
 * site, and the card builds up over three seconds on a fine grid.
 */
const HEADING_MS = 1000;
const FOOT_AT = 300;
const COPY_AT = 500;
const PORTRAIT_AT = 1100;
const PORTRAIT_MS = 3000;
const PORTRAIT_COLUMNS = 28;
/** The copy is long, so it still types briskly: all of it in about seven seconds. */
const COPY_STEP = 8;
/** And holds for a breath between the two paragraphs. */
const PARAGRAPH_PAUSE = 400;

/** Enough copies of the name for one run to outlast any window's height. */
const STRIP_REPEAT = 12;

export function InfoAbout() {
  return (
    <section
      aria-labelledby="info-name"
      className="relative flex flex-col gap-10 px-3 pt-4 pb-16 lg:block lg:h-screen lg:overflow-hidden lg:p-0 lg:[container-type:inline-size]"
    >
      <h1
        id="info-name"
        className={`${DISPLAY} leading-[0.8] text-strong max-lg:order-1 lg:absolute lg:top-[1.042cqw] lg:left-[0.833%] lg:w-[23.611cqw] lg:leading-[4.444cqw]`}
      >
        <Link href="/" className="transition-colors duration-300 hover:text-navy">
          <RevealText as="span" className="block" text={site.name} duration={HEADING_MS} />
        </Link>
      </h1>

      <nav
        aria-label="Site"
        className={`${SMALL} flex justify-between gap-4 text-grey max-lg:hidden lg:absolute lg:top-0 lg:left-[31.319%] lg:w-[67.014%] lg:px-[1.111cqw] lg:py-[1.667cqw]`}
      >
        {/* Scrambling under the pointer, like the nav's elsewhere. */}
        {info.links.map((link) => (
          <HackyLink
            key={link.label}
            href={link.href}
            label={link.label}
            className="transition-colors duration-300 hover:text-strong"
          />
        ))}
      </nav>

      <InfoSections
        headingMs={HEADING_MS}
        footAt={FOOT_AT}
        panels={{
          about: <AboutPanel />,
          experiences: (
            <>
              {/* Below `lg`, where the sections run down the page, the work
                  history opens on a line of its own, as Skills does. */}
              <h2 className="font-sans text-[24px] leading-[1.2] font-medium tracking-[-0.02em] text-graphite lg:hidden">
                {experiencesIntro.heading}
              </h2>
              <InfoExperiences />
            </>
          ),
          skills: <InfoSkills />,
          tools: <InfoTools />,
        }}
      />

      {/* Figma 383:27140: 200×41 at 12, 577, under the index. On a window
          shorter than the frame that would crowd the lettering along the
          foot (9.444cqw tall), so it rises to keep 5.556cqw clear above that
          box — the button itself is 2.847cqw — and never past 25cqw, just
          under the index. Below `lg` it belongs to About (AboutPanel). */}
      <ResumeButton
        at={FOOT_AT}
        className="max-lg:hidden lg:absolute lg:top-[clamp(25cqw,calc(100vh_-_17.847cqw),40.069cqw)] lg:left-[0.833%]"
      />

      {/* The strip down the right edge, 24 wide, the name running down it on
          a loop: two identical runs stacked, the pair sliding down by one run
          and starting over, so the seam never shows. */}
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 hidden w-[1.667cqw] overflow-hidden bg-navy lg:block"
      >
        <div className="info-strip">
          {[0, 1].map((run) => (
            <div key={run} className="flex flex-col items-center gap-[1.667cqw] pb-[1.667cqw]">
              {Array.from({ length: STRIP_REPEAT }, (_, i) => (
                <span
                  key={i}
                  className="font-mono text-[1.111cqw] leading-none font-medium text-white uppercase [writing-mode:vertical-rl]"
                >
                  {site.name.replace(" ", "")}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The first section: the portrait card and the copy beside it. */
function AboutPanel() {
  return (
    <>
      {/* Below `lg`, where the sections run down the page, the resume goes
          with About, between the portrait and the copy. */}
      <ResumeButton at={FOOT_AT} className="max-lg:order-4 lg:hidden" />
      {/* The portrait card (Figma 319:12209): 364×435 at 467,154, a hairline
          round it. Everything inside is placed against the card's own width,
          so it holds together at any size. Hovered, it lifts off the page
          as a sheet of paper (PaperCard). */}
      <PaperCard className="relative aspect-[364/435] w-full max-w-[364px] max-lg:order-3 lg:absolute lg:top-[10.694cqw] lg:left-[32.431%] lg:w-[25.278%] lg:max-w-none">
        <PixelReveal delay={PORTRAIT_AT} duration={PORTRAIT_MS} columns={PORTRAIT_COLUMNS}>
          <div className="absolute inset-0 overflow-hidden bg-[#f5f7f3] [container-type:inline-size]">
            {/* 364×377, 57 down from the top. */}
            <div className="absolute top-[15.659cqw] -left-[0.275cqw] h-[103.571cqw] w-full">
              <Image
                src="/assets/info-portrait.webp"
                alt="Hyydesi Phan, in a blur of red: dark hair falling over the forehead, the face turned off to the right."
                fill
                priority
                sizes="(min-width: 64rem) 26vw, 364px"
                quality={90}
                className="object-cover"
              />
            </div>
            <p className="absolute top-[2.747cqw] left-[3.297cqw] font-sans text-[3.846cqw] leading-normal font-bold text-graphite uppercase">
              2002
            </p>
            <div className="absolute top-[2.747cqw] left-[75.824cqw] flex w-[20.604cqw] flex-col font-sans text-[3.846cqw] leading-normal text-graphite uppercase">
              <p className="font-bold">Phan huy</p>
              <p className="flex items-center gap-[4.121cqw] whitespace-nowrap">
                <span className="font-medium italic">(de)</span>
                <span className="font-bold">the</span>
              </p>
            </div>
            <p
              aria-hidden
              className="absolute top-[90.11cqw] left-[2.473cqw] w-[68.132cqw] font-display text-[16.031cqw] leading-[12.825cqw] tracking-[-0.04em] text-strong mix-blend-plus-lighter"
            >
              {site.name}
            </p>
            {/* The hairline is drawn over the contents, as Figma strokes a
                frame, so it doesn't push them in by its own width. */}
            <div className="pointer-events-none absolute inset-0 border border-black" />
          </div>
        </PixelReveal>
      </PaperCard>

      {/* The copy, 464 wide at x 912, set 16/24 in Inter Medium with a blank
          line between the paragraphs, and centred down the card beside it
          (154 + 435 / 2). It types itself on; the characters hold their place
          while they wait, so the centring doesn't move as it goes. */}
      <TypeOnEnter
        at={COPY_AT}
        className="font-sans text-[16px] leading-[24px] font-medium text-strong max-lg:order-5 lg:absolute lg:top-[25.799cqw] lg:left-[63.333%] lg:w-[32.222%] lg:-translate-y-1/2 lg:text-[1.111cqw] lg:leading-[1.667cqw] [&>p+p]:mt-[1.5em]"
      >
        {about.map((paragraph, i) => (
          <p key={paragraph}>
            <TypeOn
              text={paragraph}
              step={COPY_STEP}
              at={about
                .slice(0, i)
                .reduce((sum, done) => sum + done.length * COPY_STEP + PARAGRAPH_PAUSE, 0)}
            />
          </p>
        ))}
      </TypeOnEnter>
    </>
  );
}
