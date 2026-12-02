import Image from "next/image";
import type { CSSProperties } from "react";
import Link from "next/link";
import { PixelReveal } from "@/components/PixelReveal";
import { ResumeButton } from "@/components/ResumeButton";
import { RevealText } from "@/components/Reveal";
import { CutoutVideo } from "@/components/CutoutVideo";
import { TypeOn } from "@/components/TypeOn";
import { TypeOnEnter } from "@/components/TypeOnEnter";
import { InfoAboutCard } from "@/components/sections/InfoAboutCard";
import { InfoExperiences } from "@/components/sections/InfoExperiences";
import { InfoSections } from "@/components/sections/InfoSections";
import { InfoSkills } from "@/components/sections/InfoSkills";
import { InfoTools } from "@/components/sections/InfoTools";
import { aboutProfile, experiencesIntro, site } from "@/data/site";

/**
 * /info (Figma 596:26965): the name in the corner, the section index in a row
 * across the top, the profile down the left, the open section beside it, and a
 * navy strip at the very edge with the name running down it. The profile
 * stays where it is while the sections change around it. The first section is
 * the figure in a turning ring beside the profile and the About copy in a grey
 * panel to the right (Figma 692:62884);
 * the second, the work history; the third, the skills; the fourth, the tools.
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
const FACTS_AT = 400;
/** One line of the profile after another. */
const FACT_STEP = 120;
const PHOTO_AT = 900;
const FIGURE_AT = 1300;
/** The ring a beat before the figure, and the strip with the first headings. */
const RING_AT = 900;
const STRIP_AT = 100;
/** The card opens with the facts. */
const CARD_AT = 400;
const PICTURE_MS = 3000;

/** Enough copies of the name for one run to outlast any window's height. */
const STRIP_REPEAT = 12;

export function InfoAbout() {
  return (
    <section
      data-info-stage
      aria-labelledby="info-name"
      className="relative flex flex-col gap-10 px-3 pt-4 pb-16 lg:block lg:h-screen lg:overflow-hidden lg:p-0 lg:[container-type:inline-size]"
    >
      {/* The left column's panel (Figma 625:35925): white, 300 wide at 12,16,
          and 16 short of the foot, with the name, the profile and the
          section's word at its foot (InfoSections) set 12 in from its edge. */}
      <div aria-hidden className="hidden bg-white lg:absolute lg:top-[1.111cqw] lg:bottom-[1.111cqw] lg:left-[0.833cqw] lg:block lg:w-[20.833cqw]" />

      <h1
        id="info-name"
        className={`${NAME} leading-[0.8] text-strong max-lg:order-1 lg:absolute lg:top-[2.222cqw] lg:left-[1.667cqw] lg:w-[19.167cqw] lg:leading-[2.986cqw]`}
      >
        <Link href="/" className="transition-colors duration-300 hover:text-navy">
          <RevealText as="span" className="block" text={site.name} duration={HEADING_MS} />
        </Link>
      </h1>

      {/* The sparkle-eyed face from Home, after PHAN as one more letter: the
          head a little taller than the capitals, standing over them by a few
          pixels at either end, half a letter's gap after the N and clear of
          HYYDESI above — placed by the frame around it, which has the head 28
          in from its left and 32 down from its top of 406 × 431. Beside the
          heading rather than in it, and it fades up once the name is in. */}
      <TypeOnEnter
        at={HEADING_MS}
        className="enter-fade pointer-events-none absolute top-[4.798cqw] left-[10.736cqw] hidden aspect-[406/431] w-[3.396cqw] lg:block"
      >
        <Image src="/home/hero-face.webp" alt="" fill unoptimized className="object-contain" />
      </TypeOnEnter>

      <InfoSections
        headingMs={HEADING_MS}
        footAt={FOOT_AT}
        panels={{
          about: <AboutPanel />,
          experiences: (
            <>
              {/* Below `lg`, where the sections run down the page, the work
                  history opens on a line of its own, as Skills does. */}
              <h2 className="font-sans text-[24px] leading-[1.35] font-medium tracking-[-0.02em] text-graphite lg:hidden">
                {experiencesIntro.heading}
              </h2>
              <InfoExperiences />
            </>
          ),
          skills: <InfoSkills />,
          tools: <InfoTools />,
        }}
      />

      <Profile />

      {/* The strip down the right edge, 24 wide, the name running down it on
          a loop: two identical runs stacked, the pair sliding down by one run
          and starting over, so the seam never shows. */}
      <TypeOnEnter
        at={STRIP_AT}
        className="enter-mask absolute inset-y-0 right-0 hidden w-[1.667cqw] overflow-hidden bg-navy lg:block"
      >
        <div aria-hidden className="info-strip">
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
      </TypeOnEnter>
    </section>
  );
}

/**
 * The first section: the figure in its ring, and the panel of copy on the
 * right.
 */
function AboutPanel() {
  return (
    <>
      {/* The ring of ticks (Figma 692:62896), 500 square at 349,111 —
          between the profile and the grey panel — turning slowly behind the
          figure. It fades up just before the figure starts to come in. */}
      <TypeOnEnter
        at={RING_AT}
        className="pointer-events-none absolute hidden lg:top-[7.708cqw] lg:left-[24.236cqw] lg:block lg:size-[34.722cqw]"
      >
        <div aria-hidden className="enter-fade absolute inset-0 [--fade-ms:1600ms]">
          <Image
            src="/assets/info-ring.webp"
            alt=""
            fill
            sizes="42vw"
            className="info-ring max-w-none"
          />
        </div>
      </TypeOnEnter>

      {/* The figure (Figma 692:62897): 485 tall, 138.5 down, on the ring's
          centre (599 across) — turning on the spot, a loop cut out of a
          turnaround clip with its ground taken away (234×614, so a touch
          wider than Figma's 182). */}
      <div
        role="img"
        aria-label="Hyydesi Phan, illustrated head to toe, turning slowly on the spot: a navy beanie, black glasses, a dark green bomber over a grey hoodie, wide black trousers and tan boots."
        className="relative mx-auto aspect-[234/614] w-[160px] max-lg:order-5 lg:absolute lg:top-[9.618cqw] lg:left-[41.597cqw] lg:w-[12.836cqw] lg:-translate-x-1/2"
      >
        <PixelReveal delay={FIGURE_AT} duration={PICTURE_MS} columns={12}>
          <CutoutVideo
            webm="/assets/info-figure-turn.webm"
            hevc="/assets/info-figure-turn.mov"
            poster="/assets/info-figure-turn.webp"
            className="absolute inset-0 size-full object-contain"
          />
        </PixelReveal>
      </div>

      {/* The copy, in its panel on the right, rolling up through it. */}
      <InfoAboutCard at={CARD_AT} />
    </>
  );
}

/**
 * The profile down the left (Figma 610:35480), 276 wide at 24,150 in the
 * white panel: the picture, the name with its badge over the handle, a line each for the
 * role, the place and X, and the resume. It sits outside the sections, so it
 * stays where it is while they slide by.
 */
function Profile() {
  const { name, handle, facts } = aboutProfile;
  const LINE = "font-mono text-[14px] leading-[1.32] font-medium tracking-[-0.04em] whitespace-nowrap lg:text-[0.972cqw]";
  return (
    <div className="flex flex-col gap-10 max-lg:order-3 lg:absolute lg:top-[10.417cqw] lg:left-[1.667cqw] lg:z-10 lg:w-[19.167cqw] lg:gap-[2.778cqw]">
      <div className="flex flex-col gap-[21px] lg:gap-[1.458cqw]">
        {/* The picture (Figma 599:27369): 163 square, a cut-out on the page
            with no frame, so it can twitch from side to side (`birthday-wobble`). */}
        <div className="birthday-wobble relative size-[163px] lg:size-[11.319cqw]">
          <PixelReveal delay={PHOTO_AT} duration={PICTURE_MS} columns={14}>
            <Image
              src="/assets/info-birthday.webp"
              alt="Hyydesi Phan as a boy, a black and white cut-out in a blue party hat, between a hand-painted blue 2 and 5, with an iced matcha."
              fill
              priority
              sizes="(min-width: 64rem) 12vw, 163px"
              quality={90}
              className="object-contain"
            />
          </PixelReveal>
        </div>

        <TypeOnEnter at={FACTS_AT} className="flex flex-col gap-1 lg:gap-[0.278cqw]">
          <p className="flex items-center gap-3 lg:gap-[0.833cqw]">
            <span className="font-mono text-[24px] leading-[1.32] font-medium tracking-[-0.04em] whitespace-nowrap text-strong lg:text-[1.667cqw]">
              <TypeOn text={name} step={24} />
            </span>
            {/* The badge comes up as the name finishes typing. */}
            <Image
              src="/assets/icon-verified.svg"
              alt="Verified"
              width={18}
              height={19}
              className="enter-fade h-[18.8px] w-[17.88px] [--mask-at:240ms] lg:h-[1.306cqw] lg:w-[1.242cqw]"
            />
          </p>
          <p className="font-mono text-[16px] leading-[1.32] tracking-[-0.04em] text-muted lg:text-[1.111cqw]">
            <TypeOn text={handle} at={FACT_STEP} step={24} />
          </p>
        </TypeOnEnter>
      </div>

      <div className="flex flex-col gap-8 lg:gap-[2.222cqw]">
        <TypeOnEnter at={FACTS_AT + 2 * FACT_STEP} className="flex flex-col gap-[14px] lg:gap-[0.972cqw]">
          <ul className="contents">
            {facts.map((fact, i) => {
              const text = <TypeOn text={fact.label} at={i * FACT_STEP} step={24} />;
              return (
                <li
                  key={fact.label}
                  className="flex items-center gap-2.5 lg:gap-[0.694cqw]"
                  style={{ "--mask-at": `${i * FACT_STEP}ms` } as CSSProperties}
                >
                  {/* Each icon comes up as its line starts typing. */}
                  <Image
                    src={fact.icon}
                    alt=""
                    width={20}
                    height={20}
                    className="enter-fade size-5 shrink-0 lg:size-[1.389cqw]"
                  />
                  {fact.href ? (
                    <a
                      href={fact.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${LINE} text-[#3c94ff] transition-colors duration-300 hover:text-navy`}
                    >
                      {text}
                    </a>
                  ) : (
                    <span className={`${LINE} text-strong`}>{text}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </TypeOnEnter>

        <ResumeButton at={FACTS_AT + 5 * FACT_STEP} />
      </div>
    </div>
  );
}
