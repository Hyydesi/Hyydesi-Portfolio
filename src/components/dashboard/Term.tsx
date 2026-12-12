"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { GLOSSARY, type GlossaryKey } from "./glossary";

/**
 * A term with its explanation on hover or keyboard focus: dotted underline,
 * and a card under it (or above, near the foot of the window) kept inside the
 * window's edges. The words come from glossary.ts unless `children` overrides
 * the label.
 */

const TIP_W = 280;

export function Term({ k, children }: { k: GlossaryKey; children?: ReactNode }) {
  const entry = GLOSSARY[k];
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<{ left: number; top: number; above: boolean } | null>(null);

  const show = () => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) return;
    const left = Math.min(Math.max(8, box.left), window.innerWidth - TIP_W - 8);
    const above = box.bottom > window.innerHeight - 160;
    setAt({ left, top: above ? box.top - 6 : box.bottom + 6, above });
  };
  const hide = () => setAt(null);

  return (
    <span
      ref={ref}
      className="term"
      tabIndex={0}
      aria-describedby={at ? id : undefined}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children ?? entry.label}
      {at ? (
        <span
          id={id}
          role="tooltip"
          className="term-tip"
          style={{ left: at.left, top: at.top, width: TIP_W, transform: at.above ? "translateY(-100%)" : undefined }}
        >
          <b>{entry.label}</b>
          {entry.tip}
        </span>
      ) : null}
    </span>
  );
}

/** A glossary label as plain text, for places a tooltip can't sit (options). */
export const label = (k: GlossaryKey) => GLOSSARY[k].label;
