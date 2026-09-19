import Image from "next/image";
import type { WorkStory } from "@/data/projects";
import { BackToWork } from "./BackToWork";
import { HeroParallax } from "./HeroParallax";
import {
  ABOUT_CLASS,
  INSET,
  ProjectFoot,
  ProjectStrip,
  ProjectTopBar,
  ScrollPrompt,
  TITLE_CLASS,
} from "./ProjectChrome";
import { ProjectHero } from "./ProjectHero";
import { RevealText } from "./Reveal";

/**
 * A project's page (Figma 209:20780).
 *
 * The hero is a screen tall and scrolls away like the rest of the page, with
 * the name and the strip of projects across its top, while its picture drifts
 * behind at half speed and darkens (HeroParallax). Only the row of facets
 * across the middle and the paragraph along the foot hold still: they are
 * fixed to the window, and the hero's `clip-path` — which, unlike `overflow`,
 * clips fixed descendants too — cuts them off at its bottom edge, so as the
 * write-up rides up they are wiped away under it rather than sitting on top.
 *
 * Over the hero, words come in with the /work headlines' block reveal and the
 * thumbnails under the rails' rising mask (see Reveal). The write-up below has
 * no entrance of its own: it is simply there as it rides up.
 *
 * Every size is in `cqw` of the page, which is Figma's 1440 frame, with a floor
 * under the type so it stays readable on a narrow window, where the write-up's
 * two columns also stack.
 */

type Fact = { label: string; values: string[] };

export function ProjectDetail({ story }: { story: WorkStory }) {
  const { detail } = story;

  const facts: Fact[] = [
    { label: "Project name", values: [detail.fullName ?? story.name] },
    ...(detail.industries ? [{ label: "Industries", values: detail.industries }] : []),
    { label: "Year", values: [story.year] },
    { label: "Roles", values: detail.roles ?? story.roles },
    ...(detail.types ? [{ label: "Types", values: detail.types }] : []),
    ...(detail.tools ? [{ label: "Tools", values: detail.tools }] : []),
  ];

  return (
    <main className="relative [container-type:inline-size]">
      <section data-project-top className="relative h-screen bg-[#f8f7f2] text-white [clip-path:inset(0)]">
        <HeroParallax>
          <ProjectHero story={story} priority />
        </HeroParallax>

        {/* The name, and the strip of projects. The strip and the prompt
            below stay on screen through a slide to another project, so a page
            arrived at that way shows them without an entrance. */}
        <ProjectTopBar>
          <RevealText as="h1" text={story.title} bar="bg-white" className={TITLE_CLASS} />
          <div data-slide-keep>
            <ProjectStrip story={story} still="slide" />
          </div>
        </ProjectTopBar>

        {/* Figma 209:20874 — the facets, fixed across the middle of the window. */}
        <ul
          className="fixed inset-x-0 top-1/2 flex -translate-y-1/2 justify-between gap-4 font-text text-[max(1.389cqw,12px)] leading-normal uppercase"
          style={{ paddingInline: INSET }}
        >
          {detail.facets.map((facet, i) => (
            <RevealText key={facet} as="li" text={facet} bar="bg-white" delay={250 + i * 80} />
          ))}
        </ul>

        <ProjectFoot>
          <RevealText text={story.about} bar="bg-white" delay={550} className={ABOUT_CLASS} />
          <div data-slide-keep className="shrink-0">
            <ScrollPrompt still="slide" />
          </div>
        </ProjectFoot>
      </section>

      {/* Figma 209:21200 — the write-up, which rides up over the hero's fixed words. */}
      <section
        data-project-writeup
        className="relative flex min-h-screen flex-col gap-12 bg-canvas py-[max(8.333cqw,64px)] lg:flex-row lg:items-start lg:gap-[6.944cqw]"
        style={{ paddingInline: INSET }}
      >
        {/* Held where it lands, at the section's top padding, while the facts
            run on beside it; once they end, the two leave together. */}
        <div className="flex flex-1 flex-col gap-[max(4.167cqw,32px)] lg:sticky lg:top-[max(8.333cqw,64px)]">
          <div className="flex flex-col gap-[max(1.111cqw,12px)]">
            {detail.wordmark ? (
              // At its own height on the 1440 frame (32 for most; a little
              // more where the file leaves room for a shadow), floored at 13/16
              // of that on a narrow window.
              <Image
                src={detail.wordmark.src}
                alt={story.name}
                width={detail.wordmark.width}
                height={detail.wordmark.height}
                className="w-auto self-start"
                style={{
                  height: `max(${((detail.wordmark.height / 1440) * 100).toFixed(3)}cqw, ${(
                    (detail.wordmark.height * 13) /
                    16
                  ).toFixed(1)}px)`,
                }}
              />
            ) : (
              <div className="flex items-center gap-[max(0.88cqw,10px)]">
                {detail.logo ? (
                  <Image
                    src={detail.logo}
                    alt=""
                    width={36}
                    height={36}
                    className="size-[max(2.5cqw,28px)] shrink-0"
                  />
                ) : null}
                {/* SF Pro Display Semibold in Figma; Inter stands in for it. */}
                <p className="font-sans text-[max(1.389cqw,16px)] leading-normal font-semibold text-[#3e3e3e]">
                  {story.name}
                </p>
              </div>
            )}
            {detail.headline ? (
              <h2 className="font-text text-[max(3.333cqw,30px)] leading-[1.29] text-strong capitalize">
                {detail.headline.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </h2>
            ) : null}
          </div>
          <p className="font-text text-[max(1.667cqw,17px)] leading-[1.5] text-strong">{detail.body}</p>
        </div>

        {/* Figma 209:21199 — label and values in 16, a hairline between each
            pair with 16 either side of it. */}
        <dl className="flex w-full flex-col lg:w-[30.972cqw]">
          {facts.map((fact, i) => (
            <div
              key={fact.label}
              className={[
                "flex gap-[max(2.222cqw,20px)] py-[max(1.111cqw,12px)] font-sans text-[max(1.111cqw,14px)] leading-normal first:pt-0 last:pb-0",
                i > 0 ? "border-t border-grey/30" : "",
                fact.values.length > 1 ? "items-start" : "items-center",
              ].join(" ")}
            >
              <dt className="w-[max(10.417cqw,120px)] shrink-0 text-muted">{fact.label}</dt>
              <dd className="flex flex-col gap-[max(0.833cqw,8px)] font-semibold text-strong">
                {fact.values.map((value) => (
                  <span key={value}>{value}</span>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <BackToWork />
    </main>
  );
}
