"use client";

import type { CSSProperties, ReactNode } from "react";
import { useIntroSettled } from "./useIntroSettled";

/**
 * Holds every TypeOn inside it until the page is clear to enter, then
 * releases them together, `at` ms later. TypeOn itself is CSS only and waits
 * for `data-typing` on an ancestor; this is that ancestor.
 */
export function TypeOnEnter({
  at = 0,
  className,
  children,
}: {
  at?: number;
  className?: string;
  children: ReactNode;
}) {
  const settled = useIntroSettled();
  return (
    <div
      className={className}
      data-typing={settled ? "" : undefined}
      style={{ "--enter": `${at}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}
