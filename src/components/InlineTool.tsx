"use client";

import { useEffect, useRef, useState } from "react";
import { VoxelMark } from "@/components/voxel/VoxelMark";

/**
 * A tool's voxel mark (the one /info's tools grid builds) set in a line of
 * revealed copy, just before the tool's name. It waits, unseen — no size,
 * no opacity — until its words ink in (ScrollRevealText flags the piece it
 * sits in `data-inked`), then grows out of nothing, turns once round once it
 * is full size, and floats gently after. Hovered, it turns round again.
 *
 * For someone who has asked for less movement, the copy isn't revealed and
 * it is simply there.
 */
/** How long it takes to grow to full size, before it turns. */
const GROW_MS = 600;

export function InlineTool({ slug, name }: { slug: string; name: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  const [spins, setSpins] = useState(0);

  useEffect(() => {
    const piece = ref.current?.parentElement;
    if (!piece) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(true);
      return;
    }
    // Once it has come, it stays: the words around it fade back on their own.
    const check = () => {
      if (piece.hasAttribute("data-inked")) setShown(true);
    };
    check();
    const observer = new MutationObserver(check);
    observer.observe(piece, { attributes: true, attributeFilter: ["data-inked"] });
    return () => observer.disconnect();
  }, []);

  return (
    <span
      ref={ref}
      aria-hidden
      // The copy around it lets clicks through; the mark itself takes the hover.
      className="pointer-events-auto relative mr-[0.24em] inline-block size-[1.5em] align-[-0.36em]"
      style={{
        opacity: shown ? 1 : 0,
        scale: shown ? "1" : "0",
        transition: `opacity ${GROW_MS * 0.6}ms ease-out, scale ${GROW_MS}ms cubic-bezier(0.34, 1.56, 0.64, 1)`,
      }}
      onPointerEnter={(e) => {
        if (shown && e.pointerType !== "touch") setSpins((n) => n + 1);
      }}
    >
      <VoxelMark
        slug={slug}
        alt={`${name} logo`}
        active={shown}
        intro={shown}
        introDelay={GROW_MS}
        hovered={false}
        spinKey={spins}
      />
    </span>
  );
}
