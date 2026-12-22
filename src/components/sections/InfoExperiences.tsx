"use client";

import Image from "next/image";
import { STAGE } from "@/components/stage";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { type Experience, experiences } from "@/data/site";

/**
 * /info's second section (Figma 319:12096 and 319:12489): the work history as
 * a column of white cards that scrolls in its own box, from y 74 to the foot
 * of the window — raised from Figma's 105 to give the cards more room. The page itself is one screen, so the wheel anywhere on it
 * drives the box.
 *
 * Each card carries its picture at one fixed place on the screen — 200 square,
 * centred on the cards, 90 below the top of the box — and clips it to its own
 * edges. So the
 * picture seems to stand still while the cards slide over it, and changes to
 * whichever card is passing through that place, split along the gap while two
 * share it.
 *
 * A card's words are in ink while the card is the one across the picture's
 * middle, and grey before it gets there and after it has gone. While the
 * middle is in the gap between two cards, the last one keeps its ink, so
 * there is always one card in ink.
 *
 * The cards are read where they stand and don't open any more. The opened
 * entry (the picture large on the left, the role, location and duration, and
 * what was done, grown into from the card) is kept below, with its toggle,
 * for if it comes back; nothing calls it now.
 *
 * Below `lg` the cards simply stack, each with its picture the card's full
 * width over the words, and no number; on a tablet the picture stands at the
 * card's left with the number and the words beside it, so three or four jobs
 * are in view at once.
 *
 * Home carries the same section inside its pinned sequence, where nothing
 * scrolls but the page: there the box is driven instead — `progress` (0 → 1)
 * sets how far down it is — and the wheel is left to the page.
 */

/** Where the standing picture sits, from the top of the box (Figma 195 − 105). */
const PICTURE_TOP = "6.25cqw";

/** The open and close, and the picture's move with them. */
const OPEN_MS = 700;
const CLOSE_MS = 600;
const OPEN_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** "Singapore (Hybrid)" → the place, and how the work was done there. */
function split(place: string) {
  const match = place.match(/^(.*?)\s*\((.*)\)$/);
  return match ? { city: match[1], mode: match[2] } : { city: place, mode: "" };
}

/**
 * The last two words held together with a no-break space, so a line that
 * wraps never leaves one word on its own — `text-pretty` alone lets a long one
 * through.
 */
function unorphan(text: string) {
  return text.replace(/ (\S+)$/, " $1");
}

/** What a toggle has to animate from: the cards' heights, and where the picture stood. */
type Before = {
  heights: Map<number, number>;
  picture: { index: number; rect: DOMRect; card: DOMRect } | null;
};

/** Where the box sits on /info: from y 74 to the foot, under the index and as wide as it. */
const INFO_BOX = "max-lg:order-5 lg:absolute lg:top-[5.139cqw] lg:bottom-0 lg:left-[24.236%] lg:w-[73.125%]";

export function InfoExperiences({
  progress,
  wheel = true,
  className = INFO_BOX,
}: {
  /** Drives the box from outside, 0 → 1, rather than letting it scroll itself. */
  progress?: number;
  /** Whether the wheel anywhere on the page scrolls the box. */
  wheel?: boolean;
  /** The box's place. */
  className?: string;
}) {
  const driven = progress !== undefined;
  const boxRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLLIElement | null)[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const openRef = useRef<number | null>(null);
  const closing = useRef(false);
  const before = useRef<Before | null>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const stage = window.matchMedia(STAGE);
    let current = 0;

    // Each card's distance from the top of the box as it scrolls, which keeps
    // its picture at the one place on the screen and says whether the card is
    // the one passing through it.
    const place = () => {
      // The standing picture's middle, from the top of the box. It is read
      // off the picture's place in its card plus the offset it was last given,
      // so it comes out right even when the box has jumped since that pass.
      const standing = box.querySelector<HTMLElement>("[data-standing]");
      const holder = standing?.closest("li");
      const middle =
        standing && holder
          ? standing.getBoundingClientRect().top -
            holder.getBoundingClientRect().top +
            (parseFloat(holder.style.getPropertyValue("--card-top")) || 0) +
            standing.offsetHeight / 2
          : 0;
      const hit = cardRefs.current.findIndex((card) => {
        const top = card ? card.offsetTop - box.scrollTop : 0;
        return card !== null && top <= middle && top + card.offsetHeight > middle;
      });
      if (hit >= 0) current = hit;
      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        card.style.setProperty("--card-top", `${card.offsetTop - box.scrollTop}px`);
        card.toggleAttribute("data-current", !stage.matches || i === current);
      });
    };

    // On /info the wheel anywhere on the page scrolls the cards, since nothing
    // else on the page moves. Driven, the wheel is the page's.
    const onWheel = (event: WheelEvent) => {
      if (!wheel || driven || !stage.matches || box.contains(event.target as Node)) return;
      // Kept on the page while another section of /info is open; not its wheel then.
      if (box.closest("[inert]")) return;
      box.scrollBy({ top: event.deltaY });
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && openRef.current !== null) toggleRef.current(null);
    };

    place();
    box.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    stage.addEventListener("change", place);
    const observer = new ResizeObserver(place);
    observer.observe(box.firstElementChild ?? box);
    return () => {
      box.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      stage.removeEventListener("change", place);
      observer.disconnect();
    };
  }, [wheel, driven]);

  // Driven, the box is set as far down as it has been told; the scroll event
  // that follows places the cards.
  useEffect(() => {
    const box = boxRef.current;
    if (!box || progress === undefined) return;
    box.scrollTop = progress * (box.scrollHeight - box.clientHeight);
  }, [progress]);

  /**
   * Opens `next`, or closes the open card — for the one already open, for
   * null, or on the way to opening another, which waits for the close.
   */
  function toggle(next: number | null) {
    if (closing.current) return;
    const current = openRef.current;
    if (current !== null) close(current === next ? null : next);
    else if (next !== null) openCard(next);
  }

  /** Notes where the card and its standing picture are, then opens it. */
  function openCard(index: number) {
    const card = cardRefs.current[index];
    if (!card) return;
    const standing = card.querySelector<HTMLElement>("[data-standing]");
    before.current = {
      heights: new Map([[index, card.offsetHeight]]),
      picture: standing
        ? { index, rect: standing.getBoundingClientRect(), card: card.getBoundingClientRect() }
        : null,
    };
    openRef.current = index;
    setOpen(index);
  }

  /**
   * The open run backwards, on the open card as it stands: the words go, the
   * picture travels back to where the standing picture is and shrinks to it,
   * and the card draws in to a closed card's height. Only then does it turn
   * back into a closed card, whose own picture is waiting at that very spot.
   */
  function close(then: number | null) {
    const index = openRef.current;
    const box = boxRef.current;
    const card = index === null ? null : cardRefs.current[index];
    const finish = () => {
      closing.current = false;
      if (card) {
        card.style.height = "";
        card.style.transition = "";
      }
      openRef.current = null;
      setOpen(null);
      if (then !== null) requestAnimationFrame(() => openCard(then));
    };
    if (!box || !card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    closing.current = true;

    // Where the picture goes back to: the standing picture's spot, which every
    // closed card holds.
    const standing = box.querySelector<HTMLElement>("li:not([data-open]) [data-standing]");
    const closedHeight = standing?.closest("li")?.offsetHeight ?? card.offsetHeight;
    const picture = card.querySelector<HTMLElement>("[data-open-picture]");
    const words = card.querySelector<HTMLElement>("[data-open-words]");
    const cardRect = card.getBoundingClientRect();

    if (picture && standing) {
      const from = picture.getBoundingClientRect();
      const to = standing.getBoundingClientRect();
      picture.style.transformOrigin = "top left";
      picture.style.transition = `transform ${CLOSE_MS}ms ${OPEN_EASE}`;
      picture.style.transform = `translate(${to.left - cardRect.left - (from.left - cardRect.left)}px, ${
        to.top - cardRect.top - (from.top - cardRect.top)
      }px) scale(${to.width / from.width})`;
    }
    if (words) {
      words.style.animation = "none";
      words.style.transition = `opacity ${CLOSE_MS / 2}ms ease, transform ${CLOSE_MS / 2}ms ease`;
      words.style.opacity = "0";
      words.style.transform = "translateY(12px)";
    }
    card.style.height = `${card.offsetHeight}px`;
    card.getBoundingClientRect();
    card.style.transition = `height ${CLOSE_MS}ms ${OPEN_EASE}`;
    card.style.height = `${closedHeight}px`;

    window.setTimeout(finish, CLOSE_MS);
  }
  // The key listener is set up once; it reaches the current `toggle` through here.
  const toggleRef = useRef(toggle);
  toggleRef.current = toggle;

  // Plays the change from where things stood to where they now are.
  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    if (!was) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Each card that changed grows or shrinks from its old height.
    for (const [i, from] of was.heights) {
      const card = cardRefs.current[i];
      if (!card) continue;
      const to = card.offsetHeight;
      if (to === from) continue;
      card.style.height = `${from}px`;
      card.getBoundingClientRect();
      card.style.transition = `height ${OPEN_MS}ms ${OPEN_EASE}`;
      card.style.height = `${to}px`;
      const done = (event: TransitionEvent) => {
        if (event.target !== card || event.propertyName !== "height") return;
        card.style.height = "";
        card.style.transition = "";
        card.removeEventListener("transitionend", done);
      };
      card.addEventListener("transitionend", done);
    }

    // And the picture travels from where it stood to its place in the open
    // card, measured against the card so the box's own scroll doesn't count.
    if (was.picture) {
      const card = cardRefs.current[was.picture.index];
      const picture = card?.querySelector<HTMLElement>("[data-open-picture]");
      if (card && picture) {
        const now = picture.getBoundingClientRect();
        const cardNow = card.getBoundingClientRect();
        const dx = was.picture.rect.left - was.picture.card.left - (now.left - cardNow.left);
        const dy = was.picture.rect.top - was.picture.card.top - (now.top - cardNow.top);
        const scale = was.picture.rect.width / now.width;
        picture.style.transformOrigin = "top left";
        picture.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
        picture.getBoundingClientRect();
        picture.style.transition = `transform ${OPEN_MS}ms ${OPEN_EASE}`;
        picture.style.transform = "";
      }
    }
  }, [open]);

  // An opened card is brought up to the top of the box, whole — unless the box
  // is driven, where only the page moves it.
  useEffect(() => {
    if (driven) return;
    const box = boxRef.current;
    const card = open === null ? null : cardRefs.current[open];
    if (box && card) box.scrollTo({ top: card.offsetTop, behavior: "smooth" });
  }, [open, driven]);

  return (
    <div
      ref={boxRef}
      // On /info, where it scrolls itself, the section index reads its ends
      // to know when a scroll should move on to the next section instead.
      data-section-scroll={driven ? undefined : ""}
      className={`no-scrollbar ${className} ${
        driven ? "lg:overflow-hidden" : "lg:overflow-y-auto lg:overscroll-contain"
      }`}
    >
      {/* Led in so that, before any scroll, the first card sits centred on the
          standing picture and holds it whole: 6.25 + 13.889 / 2 − 14.861 / 2. */}
      {/* `text-pretty`, so no point or role leaves one word alone on its last
          line. */}
      <ol className="flex flex-col gap-2 text-pretty lg:gap-[0.486cqw] lg:pt-[5.764cqw]">
        {experiences.map((job, i) => (
          <li
            key={job.company}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            data-open={open === i ? "" : undefined}
            className="group relative overflow-hidden bg-white"
          >
            {/* Read where it stands; the cards no longer open. */}
            <div className="block w-full text-left">
              {open === i ? <Opened job={job} /> : <Closed job={job} index={i} />}
            </div>
          </li>
        ))}
      </ol>
      {/* Room after the last card, so it too can be scrolled up through the
          standing picture. */}
      <div aria-hidden className="hidden lg:block lg:h-[calc(100%-21.111cqw)]" />
    </div>
  );
}

/** Ink while the card is passing through the picture, grey otherwise. */
const TONE = "text-faint transition-colors duration-500 group-data-[current]:text-strong";

/**
 * A card at rest (Figma 319:12381): 214 tall, the number over the company. The
 * columns have fixed widths — 304 for the company, 225 for the role from just
 * past the picture, 94 for the dates — so nothing runs under the picture.
 */
function Closed({ job, index }: { job: Experience; index: number }) {
  const { city, mode } = split(job.place);
  const [from, to] = job.dates.split(" – ");
  return (
    <span className="flex flex-col justify-between gap-6 px-4 py-6 tab:min-h-[272px] tab:pr-6 tab:pl-[280px] lg:h-[14.861cqw] lg:gap-0 lg:px-[1.111cqw] lg:py-[1.667cqw]">
      <span className="font-mono text-[14px] leading-[24px] text-grey max-md:hidden lg:text-[max(1.111cqw,var(--type-min,0px))] lg:leading-[1.667cqw]">
        {String(index + 1).padStart(2, "0")}
      </span>

      {/* The picture, held at one place on the screen whatever the card's
          scroll; below `lg`, simply in the card, across its full width. */}
      <span
        data-standing
        aria-hidden
        className="relative block aspect-square w-full overflow-hidden bg-[#d9d9d9] tab:absolute tab:top-4 tab:left-4 tab:w-[240px] lg:absolute lg:top-[calc(var(--picture-top)-var(--card-top,0px))] lg:left-1/2 lg:w-[13.889cqw] lg:-translate-x-1/2"
        style={{ ["--picture-top" as string]: PICTURE_TOP }}
      >
        <Image src={job.image} alt="" fill sizes="(min-width: 744px) 240px, 100vw" className="object-cover" />
      </span>

      <span className="flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-0">
        <span
          className={`font-sans text-[24px] leading-[28px] font-bold tab:text-[32px] tab:leading-[36px] lg:w-[21.111cqw] lg:shrink-0 lg:text-[2.222cqw] lg:leading-[2.222cqw] ${TONE}`}
        >
          {job.company}
        </span>
        <span className="flex items-end justify-between gap-6 lg:ml-auto lg:gap-[1.111cqw]">
          <span
            className={`flex flex-col gap-1 font-sans text-[14px] leading-[24px] tab:text-[16px] lg:w-[15.625cqw] lg:gap-[0.278cqw] lg:text-[max(0.972cqw,var(--type-min,0px))] lg:leading-[1.667cqw] ${TONE}`}
          >
            {/* Tighter than the lines under it, and set a little apart from them. */}
            <span className="mb-1 text-[16px] leading-[20px] font-bold tab:text-[18px] tab:leading-[24px] lg:mb-[0.556cqw] lg:text-[max(1.111cqw,var(--type-min,0px))] lg:leading-[1.389cqw]">
              {unorphan(job.role)}
            </span>
            <span className="font-medium">{city}</span>
            {mode ? <span className="font-medium">{mode}</span> : null}
          </span>
          <span
            className={`text-right font-sans text-[14px] leading-[20px] font-semibold tab:text-[16px] tab:leading-[24px] tab:whitespace-nowrap lg:w-[6.528cqw] lg:shrink-0 lg:text-[max(0.972cqw,var(--type-min,0px))] lg:leading-[1.389cqw] ${TONE}`}
          >
            <span className="block">{from}</span>
            {to ? <span className="block">{to}</span> : null}
          </span>
        </span>
      </span>
    </span>
  );
}

/**
 * A card opened (Figma 319:12532): the picture 400 square on the left, and
 * beside it the company over a small table and the points, which come up a
 * beat after the picture sets off.
 */
function Opened({ job }: { job: Experience }) {
  const { city, mode } = split(job.place);
  const rows: [string, React.ReactNode][] = [
    ["Role", <span key="role" className="font-bold">{unorphan(job.role)}</span>],
    [
      "Location",
      <span key="location" className="flex flex-wrap gap-1 lg:gap-[0.278cqw]">
        <span>{city}</span>
        {mode ? <span className="italic">({mode})</span> : null}
        {job.freelance ? <span className="text-grey">· Freelance & contract</span> : null}
      </span>,
    ],
    ["Duration", job.dates],
  ];
  return (
    <span className="flex flex-col gap-6 p-4 lg:flex-row lg:gap-0 lg:p-[1.111cqw]">
      <span
        data-open-picture
        className="relative z-10 block aspect-square w-full shrink-0 overflow-hidden bg-[#d9d9d9] lg:w-[27.778cqw]"
      >
        <Image src={job.image} alt="" fill sizes="(min-width: 64rem) 28vw, 100vw" className="object-cover" />
      </span>

      <span
        data-open-words
        className="flex flex-1 flex-col justify-center gap-6 lg:gap-[1.667cqw] lg:px-[1.667cqw]"
        style={{ animation: `card-in ${OPEN_MS}ms ${OPEN_EASE} 200ms both` }}
      >
        <span className="flex flex-col gap-6 lg:gap-[2.222cqw]">
          <span className="font-sans text-[24px] leading-[28px] font-bold text-strong lg:text-[2.222cqw] lg:leading-[1.667cqw]">
            {job.company}
          </span>
          <span className="flex flex-col gap-2 font-sans text-[12px] font-medium lg:gap-[0.556cqw] lg:text-[max(0.833cqw,var(--type-min,0px))]">
            {rows.map(([label, value], r) => (
              <span
                key={label}
                className={`flex items-start gap-4 px-2 pb-2 lg:gap-[1.111cqw] lg:px-[0.556cqw] lg:pb-[0.556cqw] ${
                  r < rows.length - 1 ? "border-b border-canvas" : ""
                }`}
              >
                <span className="w-[60px] shrink-0 text-faint lg:w-[4.167cqw]">{label}</span>
                <span className="text-strong">{value}</span>
              </span>
            ))}
          </span>
        </span>
        <span className="flex list-disc flex-col gap-1 pl-5 font-sans text-[13px] leading-[19px] text-strong lg:gap-[0.278cqw] lg:pl-[1.354cqw] lg:text-[max(0.903cqw,var(--type-min,0px))] lg:leading-[1.319cqw]">
          {job.points.map((point) => (
            <span key={point} className="list-item">
              {unorphan(point)}
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
