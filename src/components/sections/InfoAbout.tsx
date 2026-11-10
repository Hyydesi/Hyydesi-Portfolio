import Image from "next/image";
import Link from "next/link";
import { PixelReveal } from "@/components/PixelReveal";
import { ResumeButton } from "@/components/ResumeButton";
import { RevealText } from "@/components/Reveal";
import { TypeOn } from "@/components/TypeOn";
import { TypeOnEnter } from "@/components/TypeOnEnter";
import { InfoExperiences } from "@/components/sections/InfoExperiences";
import { InfoSections } from "@/components/sections/InfoSections";
import { InfoSkills } from "@/components/sections/InfoSkills";
import { InfoTools } from "@/components/sections/InfoTools";
import { about, aboutFacts, experiencesIntro, site } from "@/data/site";

/**
 * /info (Figma 596:26965): the name in the corner, the section index in a row
 * across the top, the open section below, and a navy strip at the very edge
 * with the name running down it. The first section is a photo and the facts
 * down the left, the figure in a turning ring in the middle, and the About
 * copy to the right; the second, the work history; the third, the skills; the
 * fourth, the tools.
 *
 * On arrival the headings come in with the block reveal the rest of the site
 * uses, the copy and facts type themselves on, and a beat later the pictures
 * arrive square by square from their top edge down.
 *
 * The page draws its own header — the name and the index — so the site nav
 * is left off it (see SiteChrome).
 *
 * Like the home stage, across the width everything is a share of the 1440
 * frame and type is in `cqw`. Down the height the page fills the window: the
 * top of it is placed from the top, the lettering at the foot from the
 * bottom, and the strip runs the full height.
 *
 * Below `lg` it stacks in flow.
 */

/** Figma sets the name at 48/43 with -1.92 tracking. */
const NAME = "font-display text-[56px] tracking-[-0.04em] lg:text-[3.333cqw]";

/**
 * The entrance's beats, in ms after the page is clear. The page takes its time
 * over them: the headings' bars run half as slow again as elsewhere on the
 * site, and the pictures build up over three seconds on a fine grid, the
 * figure a beat after the photo.
 */
const HEADING_MS = 1000;
const FOOT_AT = 300;
const COPY_AT = 500;
const FACTS_AT = 400;
const PHOTO_AT = 900;
const FIGURE_AT = 1300;
const PICTURE_MS = 3000;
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
        className={`${NAME} leading-[0.8] text-strong max-lg:order-1 lg:absolute lg:top-[1.042cqw] lg:left-[0.833%] lg:w-[14.167cqw] lg:leading-[2.986cqw]`}
      >
        <Link href="/" className="transition-colors duration-300 hover:text-navy">
          <RevealText as="span" className="block" text={site.name} duration={HEADING_MS} />
        </Link>
      </h1>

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

      {/* Figma 383:27140: 200×41 at 12 — set down on the lettering along the
          foot (9.444cqw tall), 0.556cqw clear of its box, the button itself
          2.847cqw, so it stands right over ABOUT at any window height; never
          higher than 37.5cqw, clear of About's facts. Below `lg` it belongs
          to About (AboutPanel). */}
      <ResumeButton
        at={FOOT_AT}
        className="max-lg:hidden lg:absolute lg:top-[max(37.5cqw,calc(100vh_-_12.847cqw))] lg:left-[0.833%]"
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
      {/* A sand tab on the strip near its foot (Figma 596:26992): 21×11, 722
          down, flush right. */}
      <div
        aria-hidden
        className="absolute right-0 bottom-[1.181cqw] hidden h-[0.764cqw] w-[1.458cqw] bg-sand lg:block"
      />
    </section>
  );
}

/**
 * The first section: the photo and the facts down the left, the figure in its
 * ring in the middle, and the copy on the right.
 */
function AboutPanel() {
  return (
    <>
      {/* Below `lg`, where the sections run down the page, the resume goes
          with About, between the pictures and the copy. */}
      <ResumeButton at={FOOT_AT} className="max-lg:order-6 lg:hidden" />

      {/* The photo (Figma 599:27369): 178×208 at 12,123. */}
      <div className="relative aspect-[178/208] w-[178px] max-lg:order-3 lg:absolute lg:top-[8.542cqw] lg:left-[0.833cqw] lg:w-[12.361cqw]">
        <PixelReveal delay={PHOTO_AT} duration={PICTURE_MS} columns={16}>
          <Image
            src="/assets/info-photo.webp"
            alt="Hyydesi Phan in a black cap and round glasses, a passport-style photo in black and white."
            fill
            priority
            sizes="(min-width: 64rem) 13vw, 178px"
            quality={90}
            className="object-cover object-[50%_37%]"
          />
        </PixelReveal>
      </div>

      {/* The facts under it (Figma 599:35222), from y 353: JetBrains Mono 16,
          the label in faint over the value. */}
      <TypeOnEnter
        at={FACTS_AT}
        className="flex flex-col gap-[19px] font-mono text-[16px] leading-[1.32] tracking-[-0.04em] whitespace-nowrap max-lg:order-4 lg:absolute lg:top-[24.514cqw] lg:left-[0.833cqw] lg:w-[12.361cqw] lg:gap-[1.319cqw] lg:text-[1.111cqw] lg:leading-[1.458cqw]"
      >
        <dl className="contents">
          {aboutFacts.map((fact, i) => (
            <div key={fact.label} className="flex flex-col gap-1 lg:gap-[0.278cqw]">
              <dt className="text-faint">
                <TypeOn text={fact.label} at={i * 160} step={24} />
              </dt>
              <dd className="text-black">
                <TypeOn text={fact.value} at={i * 160 + 80} step={24} />
              </dd>
            </div>
          ))}
        </dl>
      </TypeOnEnter>

      {/* The ring of ticks (Figma 596:27012), 600 square on the frame's
          centre, turning slowly behind the figure. */}
      <div
        aria-hidden
        className="pointer-events-none absolute hidden lg:top-[5.208cqw] lg:left-[29.167cqw] lg:block lg:size-[41.667cqw]"
      >
        <Image
          src="/assets/info-ring.webp"
          alt=""
          fill
          sizes="42vw"
          className="info-ring max-w-none"
        />
      </div>

      {/* The figure (Figma 596:27023): 218×582, 108 down, centred. The file
          is a sheet of four turns of him side by side; this is the last. */}
      <div className="relative mx-auto aspect-[218/582] w-[160px] overflow-hidden max-lg:order-5 lg:absolute lg:top-[7.5cqw] lg:left-1/2 lg:w-[15.139cqw] lg:-translate-x-1/2">
        <PixelReveal delay={FIGURE_AT} duration={PICTURE_MS} columns={12}>
          <Image
            src="/assets/info-figure.webp"
            alt="Hyydesi Phan, illustrated head to toe: a black beanie, round glasses and a dark bomber jacket over a grey hoodie, framing the view with his fingers."
            width={1536}
            height={1024}
            priority
            sizes="(min-width: 64rem) 61vw, 640px"
            quality={90}
            className="absolute top-0 left-[-300%] h-full w-[400%] max-w-none"
          />
        </PixelReveal>
      </div>

      {/* The copy (Figma 596:27000): 299 wide at 1072,105, JetBrains Mono Bold
          13/24 with a blank line between the paragraphs. Figma cuts it off at
          415 tall with an ellipsis, so on the stage it stops at 17 lines. It
          types itself on. */}
      <TypeOnEnter
        at={COPY_AT}
        className="font-mono text-[13px] leading-[24px] font-bold text-strong max-lg:order-7 lg:absolute lg:top-[7.292cqw] lg:left-[74.444cqw] lg:line-clamp-[17] lg:w-[20.764cqw] lg:text-[0.903cqw] lg:leading-[1.667cqw] [&>p+p]:mt-[24px] lg:[&>p+p]:mt-[1.667cqw]"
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
