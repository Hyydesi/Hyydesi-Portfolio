"use client";

import Image from "next/image";
import { type CSSProperties, type PointerEvent, useState } from "react";
import { TypeOn } from "@/components/TypeOn";
import { TypeOnEnter } from "@/components/TypeOnEnter";
import { site } from "@/data/site";

/**
 * "View resume" (Figma 383:27140): the navy block with its dot and label, and
 * the arrow in a graphite square on its right end, as the works' "View all"
 * is built. It opens the PDF in a new tab, and turns white under the cursor.
 *
 * It enters with the page, `at` ms after it is clear: the block opens upward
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
        className="group enter-mask flex h-[41px] w-[200px] lg:h-[2.847cqw] lg:w-[13.889cqw]"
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
        <span className="flex flex-1 items-center gap-2 bg-navy px-4 py-2 transition-colors duration-300 group-hover:bg-white lg:gap-[0.556cqw] lg:px-[1.111cqw] lg:py-[0.556cqw]">
          <span
            aria-hidden
            className="size-[5px] shrink-0 rounded-full bg-white transition-colors duration-300 group-hover:bg-strong lg:size-[0.347cqw]"
          />
          <span className="font-text text-[14px] leading-none whitespace-nowrap text-white uppercase transition-colors duration-300 group-hover:text-strong lg:text-[0.972cqw]">
            <TypeOn text="View resume" at={150} />
          </span>
        </span>
        {/* The arrow points up and out: it leaves for a new tab. */}
        <span aria-hidden className="relative w-[30px] shrink-0 overflow-clip bg-graphite lg:w-[2.083cqw]">
          <span className="absolute inset-[26.67%_20%_26.67%_16.67%] -rotate-[42deg]">
            <Image src="/assets/icon-arrow-right.svg" alt="" fill sizes="20px" />
          </span>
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
