"use client";

import { type PointerEvent, useEffect, useRef, useState } from "react";
import { BLOCK_MS, BLOCK_STAGGER_MS, BlockReveal, riseAfterHeading } from "@/components/BlockReveal";
import { LoopVideo } from "@/components/LoopVideo";
import { RollingText } from "@/components/RollingText";
import { anton } from "@/components/anton";
import { type Service, services, servicesIntro } from "@/data/site";

/**
 * A card's width: Figma's 950 on the 1440 frame, unless the window is too
 * short for a 16:9 picture that wide plus the heading above and the caption
 * below — then as wide as the height allows.
 */
const CARD_W = "min(65.972cqw, calc((100vh - 25.6cqw) * 16 / 9))";

/**
 * Home's services (Figma 371:79756), the panel that comes up after About: the
 * heading row along the top, and under it a card a discipline in one long row
 * that runs sideways as the page scrolls.
 *
 * `progress` (0 → 1) is how far along the row is; the page's scroll drives it.
 * The first card starts a place to the right, in the second slot. The row
 * then moves a slot at a time: the card in the second slot slides back into
 * the first, pushing the one there out to the left, and the next card rises
 * from below into the room it opens up — keeping its place in the row, a gap
 * behind the card ahead, so the two never cross.
 * Once the last card is up, the row runs on until it meets the edge. Dragging the row moves it too, by handing the drag back
 * to the page as scroll through `onScrub` (in shares of the travel), so the
 * wheel and the hand never disagree about where it is.
 *
 * The heading comes in as the site's others do: the navy block reveal once
 * the panel has come to rest, the note a beat after, and from then on, while
 * the panel is on screen, the line's letters roll over one at a time. The
 * cards wait for it: the panel comes up bare, and they rise in under the
 * heading once its line is in.
 */
export function HomeServices({
  progress,
  revealed,
  rolling,
  onScrub,
}: {
  progress: number;
  revealed: boolean;
  rolling: boolean;
  onScrub: (share: number) => void;
}) {
  const viewRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  // One card and the gap after it, and how far the row then has to travel for
  // its last card to come in to the edge.
  const [{ slot, run }, setSize] = useState({ slot: 0, run: 0 });
  const travel = slot + run;
  const drag = useRef<{ x: number; id: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const view = viewRef.current;
    const row = rowRef.current;
    if (!view || !row) return;
    const measure = () => {
      const [first, second] = row.children as HTMLCollectionOf<HTMLElement>;
      setSize({
        slot: second ? second.offsetLeft - first.offsetLeft : 0,
        run: Math.max(0, row.scrollWidth - view.clientWidth),
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(view);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  // Touch scrolls the page natively, which moves the row anyway; the drag is
  // for a mouse or a pen.
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch" || e.button !== 0) return;
    drag.current = { x: e.clientX, id: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId || !travel) return;
    const dx = e.clientX - d.x;
    d.x = e.clientX;
    // Pulling left brings the next cards in, as on any carousel.
    onScrub(-dx / travel);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
  };

  // The row's offset: a slot to the right at the start, then on to the left.
  const x = slot - progress * travel;
  // How many slots the row has moved. Card `i` waits below the window, in its
  // place right behind the card ahead, while that card makes most of its way
  // back from the second slot; then it rises, easing to rest just as it lands
  // in the second slot and the card ahead in the first.
  const steps = slot ? (progress * travel) / slot : Number.POSITIVE_INFINITY;
  const shift = (i: number) => {
    const local = steps - (i - 1);
    if (i === 0 || local >= 1) return undefined;
    const rise = 1 - (1 - Math.max(0, (local - RISE_FROM) / (1 - RISE_FROM))) ** 3;
    return `translateY(${(1 - rise) * 100}vh)`;
  };

  return (
    <>
      {/* Figma 362:78922: 40 in from either edge, the line 617 wide set 36/38
          in the display face, the note 357 wide in Inter Medium 14. */}
      <div className="absolute inset-x-0 top-[8.75cqw] flex items-start justify-between px-[2.778cqw] text-strong">
        <h2 className="w-[42.847cqw] font-display text-[2.5cqw] leading-[2.639cqw]">
          <BlockReveal
            text={servicesIntro.heading}
            play={revealed}
            after={<RollingText text={servicesIntro.heading} active={rolling} />}
          />
        </h2>
        <p className="w-[24.792cqw] font-sans text-[0.972cqw] leading-[normal] font-medium">
          <BlockReveal
            text={servicesIntro.body}
            play={revealed}
            delay={BLOCK_MS / 2 + 3 * BLOCK_STAGGER_MS}
          />
        </p>
      </div>

      {/* The row, 57 under the heading's line. */}
      <div
        ref={viewRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        className={`absolute inset-x-0 top-[15.347cqw] select-none ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
      >
        <div
          ref={rowRef}
          className="flex w-max gap-[1.111cqw] px-[2.778cqw]"
          style={{ transform: `translateX(${x}px)` }}
        >
          {services.map((service, i) => (
            <Card
              key={service.title}
              service={service}
              index={i}
              shown={revealed}
              shift={shift(i)}
            />
          ))}
        </div>
      </div>
    </>
  );
}

/** How far through each slot's move the next card starts rising into the row. */
const RISE_FROM = 0.5;

/** Each card comes in this long after the one before it. */
const CARD_STAGGER_MS = 90;

/**
 * One discipline (Figma 371:79693): the 16:9 picture, and 16 under it the
 * caption (ServiceCaption). It comes in after the heading, a beat behind the
 * card before it.
 */
function Card({
  service,
  index,
  shown,
  shift,
}: {
  service: Service;
  index: number;
  shown: boolean;
  /** A transform of its own on top of the row's, while it rises into its slot. */
  shift?: string;
}) {
  return (
    <div
      className="shrink-0"
      style={{
        width: CARD_W,
        ...riseAfterHeading(shown, BLOCK_MS + BLOCK_STAGGER_MS + index * CARD_STAGGER_MS),
      }}
    >
      {/* Measured against the card from here in, so the caption keeps Figma's
          proportions to the picture however wide the window lets the card be:
          950 across is 100cqw. (The 16 under the picture is the caption's
          own padding: a gap here would be measured against the page.) */}
      <div
        className="flex flex-col [container-type:inline-size]"
        style={shift ? { transform: shift } : undefined}
      >
        <div className="relative aspect-[950/534.375] w-full overflow-hidden rounded-[12px] bg-white">
          {service.video ? (
            <LoopVideo
              src={service.video}
              small={service.videoSmall}
              poster={service.poster}
              className="pointer-events-none size-full object-cover"
            />
          ) : null}
        </div>
        <ServiceCaption service={service} index={index} />
      </div>
    </div>
  );
}

/**
 * A discipline's caption (Figma 363:79015), 12 in: its number on the left in
 * JetBrains Mono 20, its name from 202 in Anton caps — 44 rather than Figma's
 * 32, on a line as tall as itself with the number centred on it — and what it
 * covers flush right down the other side in Mono 14, 4 apart — in `cqw` of
 * the card, 950 wide in Figma. `compact` sets it for a phone: the name on the
 * left with the number in the right-hand corner, and the list under the name.
 */
export function ServiceCaption({
  service,
  index,
  compact = false,
}: {
  service: Service;
  index: number;
  compact?: boolean;
}) {
  const number = String(index + 1).padStart(2, "0");
  if (compact) {
    return (
      <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 leading-[normal]">
        <p className={`${anton.className} text-[26px] leading-none text-strong uppercase`}>
          {service.title}
        </p>
        <p className="font-mono text-[16px] font-medium text-muted">{number}</p>
        <ul className="flex flex-col gap-1 font-mono text-[13px] font-medium text-muted">
          {service.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-[20cqw_1fr_auto] items-start px-[1.263cqw] pt-[1.684cqw] leading-[normal]">
      <p className="font-mono text-[2.105cqw] leading-[4.632cqw] font-medium whitespace-nowrap text-muted">
        {number}
      </p>
      <p className={`${anton.className} pr-[1.684cqw] text-[4.632cqw] leading-none text-strong uppercase`}>
        {service.title}
      </p>
      <ul className="flex flex-col items-end gap-[0.421cqw] font-mono text-[1.474cqw] font-medium whitespace-nowrap text-muted">
        {service.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
