import Image from "next/image";
import Link from "next/link";
import { about, info, site } from "@/data/site";

/**
 * /info, on its first section (Figma 285:30122): the name set large in the
 * corner, the section index under it, the About copy in the middle column,
 * the portrait down the right, and a navy strip at the very edge with the
 * name running down it.
 *
 * The page draws its own header — the name and a row of links — so the site
 * nav is left off it (see SiteChrome).
 *
 * Like the home stage, across the width everything is a share of the 1440
 * frame and type is in `cqw`. Down the height the page fills the window: the
 * top of it is placed from the top, the progress bar and the lettering at the
 * foot from the bottom, and the portrait and the strip run the full height.
 *
 * Below `lg` it stacks in flow.
 */

/** Figma sets the display lines at 80 with -3.2 tracking. */
const DISPLAY = "font-display text-[56px] tracking-[-0.04em] lg:text-[5.556cqw]";
const SMALL = "font-sans text-[14px] leading-normal font-bold uppercase lg:text-[0.972cqw]";

/**
 * How far along the bar is filled, and so where the marker over it points:
 * 91 of 252, as Figma draws it on the first section.
 */
const PROGRESS = 91 / 252;

/** Enough copies of the name to run down the strip in any window. */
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
          {site.name}
        </Link>
      </h1>

      <nav
        aria-label="Site"
        className={`${SMALL} flex justify-between gap-4 text-grey max-lg:order-2 lg:absolute lg:top-[1.042cqw] lg:left-[31.319%] lg:w-[42.708%]`}
      >
        {info.links.map((link) => (
          <Link
            key={link.label}
            href={link.href}
            className="transition-colors duration-300 hover:text-strong"
          >
            {link.label}
          </Link>
        ))}
      </nav>

      {/* The section index. The first row is the one on screen; the rest
          have no page of their own yet. */}
      <ol
        aria-label="Sections"
        className={`${SMALL} flex flex-col gap-1.5 max-lg:order-4 lg:absolute lg:top-[14.028cqw] lg:left-[0.833%] lg:w-[18.056%] lg:gap-[0.417cqw]`}
      >
        {info.sections.map((section, i) => (
          <li
            key={section.label}
            aria-current={i === 0 ? "true" : undefined}
            className={`flex justify-between px-2 lg:px-[0.556cqw] ${
              i === 0 ? "bg-graphite text-sand" : "text-faint"
            }`}
          >
            <span className="w-[30px] lg:w-[2.083cqw]">[{i + 1}]</span>
            <span>{section.label}</span>
          </li>
        ))}
      </ol>

      <div className="font-display normal-case text-[16px] leading-[24px] text-strong max-lg:order-5 lg:absolute lg:top-[14.028cqw] lg:left-[31.319%] lg:w-[31.875%] lg:text-[1.111cqw] lg:leading-[1.667cqw] [&>p+p]:mt-[1.5em]">
        {about.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      {/* The progress bar and its marker (Figma y 622 and 600), placed from
          the foot. */}
      <div
        aria-hidden
        className="relative hidden lg:absolute lg:bottom-[8.681cqw] lg:left-[0.833%] lg:block lg:h-[0.208cqw] lg:w-[17.5cqw]"
      >
        <div className="absolute inset-0 bg-grey opacity-60" />
        <div
          className="absolute inset-y-0 left-0 bg-navy"
          style={{ width: `${PROGRESS * 100}%` }}
        />
        {/* The marker's tip sits over the end of the fill. */}
        <span
          className="absolute bottom-[0.972cqw] h-[0.764cqw] w-[0.972cqw] -translate-x-1/2 -scale-y-100"
          style={{ left: `${PROGRESS * 100}%` }}
        >
          <span className="absolute inset-x-[6.7%] top-0 bottom-1/4">
            <Image src="/assets/info-marker.svg" alt="" fill className="max-w-none" />
          </span>
        </span>
      </div>

      {/* "About" and "hyy" across the foot, white laid over the page. */}
      <p
        aria-hidden
        className={`${DISPLAY} hidden leading-normal text-white mix-blend-overlay lg:absolute lg:bottom-[0.278cqw] lg:left-[0.833%] lg:flex lg:w-[73.194%] lg:justify-between`}
      >
        <span>About</span>
        <span>hyy</span>
      </p>

      {/* Below `lg` the full-height column would be a screen and more of
          portrait, so it is cut shorter there. */}
      <div className="relative aspect-[4/5] w-full max-lg:order-3 lg:absolute lg:inset-y-0 lg:left-[75.139%] lg:w-[23.403%] lg:max-w-none lg:aspect-auto">
        <Image
          src="/assets/info-portrait.png"
          alt="Hyydesi Phan, in black and white: dark hair falling to the shoulders, a white shirt under a dark jacket, looking off to the right."
          fill
          priority
          sizes="(min-width: 64rem) 24vw, 100vw"
          quality={90}
          className="object-cover"
        />
      </div>

      {/* The strip down the right edge: the name running down it, and a sand
          mark near its foot. */}
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 hidden w-[1.458cqw] overflow-hidden bg-navy lg:block"
      >
        <div className="flex flex-col items-center gap-[1.042cqw] pt-[0.833cqw]">
          {Array.from({ length: STRIP_REPEAT }, (_, i) => (
            <span
              key={i}
              className="font-mono text-[1.111cqw] leading-none font-medium text-white uppercase [writing-mode:vertical-rl]"
            >
              {site.name.replace(" ", "")}
            </span>
          ))}
        </div>
        <span className="absolute inset-x-0 bottom-[1.181cqw] h-[0.764cqw] bg-sand" />
      </div>
    </section>
  );
}
