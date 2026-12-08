"use client";

import Image from "next/image";
import { type CSSProperties, type PointerEvent, useState } from "react";
import { TypeOn } from "@/components/TypeOn";
import { TypeOnEnter } from "@/components/TypeOnEnter";
import { site } from "@/data/site";

/**
 * "View resume" (Figma 610:35495): a navy pill, the label and an arrow
 * pointing on. It opens the PDF in a new tab, and goes graphite under the
 * cursor.
 *
 * It enters with the page, `at` ms after it is clear: the pill opens upward
 * under a mask and the label types itself on, as the home page's calls do.
 *
 * Hovered, the top of the resume's first page, cut to A4, comes up off the
 * button as a plain white sheet, with a slight turn, and leans after the
 * cursor as it moves along the button. A mouse only; on touch the button is
 * just the link.
 */
export function ResumeButton({ className = "", at = 0 }: { className?: string; at?: number }) {
  const [open, setOpen] = useState(false);
  // -1 at the button's left end to 1 at its right: how far the sheet leans.
  const [lean, setLean] = useState(0);

  const track = (event: PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    setLean(((event.clientX - box.left) / box.width) * 2 - 1);
  };

  return (
    <TypeOnEnter at={at} className={`relative ${className}`}>
      <a
        href={site.resume}
        target="_blank"
        rel="noopener noreferrer"
        className="group enter-mask flex h-[41px] w-fit items-center gap-2 btn-wipe rounded-full bg-navy py-2 pr-3 pl-4 text-white [--wipe-ink:var(--color-strong)] [--wipe:var(--color-sand)] lg:h-[2.847cqw] lg:gap-[0.556cqw] lg:py-[0.556cqw] lg:pr-[0.833cqw] lg:pl-[1.111cqw]"
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse") return;
          track(event);
          setOpen(true);
        }}
        onPointerMove={track}
        onPointerLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        <span className="font-text text-[14px] leading-none whitespace-nowrap lg:text-[0.972cqw]">
          <TypeOn text="View resume" at={150} />
        </span>
        <span
          aria-hidden
          className="relative size-5 shrink-0 transition-[translate,filter] duration-(--wipe-ms) ease-(--wipe-ease) group-hover:translate-x-0.5 group-hover:invert lg:size-[1.389cqw]"
        >
          <Image src="/assets/icon-arrow-white.svg" alt="" fill sizes="20px" />
        </span>
      </a>

      <ResumeSheet open={open} lean={lean} />
    </TypeOnEnter>
  );
}

/**
 * The sheet's resting tilt and how much more it leans toward the cursor —
 * clockwise, so its top leans in toward the page rather than off its edge.
 */
const TILT = 2.5;
const LEAN = 2;

function ResumeSheet({ open, lean }: { open: boolean; lean: number }) {
  const style: CSSProperties = {
    transform: open
      ? `translateY(0) rotate(${TILT + lean * LEAN}deg) scale(1)`
      : `translateY(14px) rotate(${TILT + 4}deg) scale(0.92)`,
    opacity: open ? 1 : 0,
  };
  return (
    <div
      aria-hidden
      className="resume-sheet pointer-events-none absolute bottom-[calc(100%+28px)] left-0 z-10 hidden aspect-[760/1075] w-[260px] lg:block lg:w-[18.056cqw]"
      style={style}
    >
      <Image
        src="/assets/resume-page-top.png"
        alt=""
        fill
        sizes="(min-width: 1024px) 26vw, 260px"
        className="object-cover object-top"
      />
    </div>
  );
}
