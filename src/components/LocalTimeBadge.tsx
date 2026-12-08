"use client";

import { useEffect, useState } from "react";
import { site } from "@/data/site";

const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: site.timeZone,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/**
 * "Working Globally / HCMC 16:05" — the clock in the Home nav and at the
 * bottom-left of the menu.
 */
export function LocalTimeBadge({
  className = "",
  onAccent = false,
}: {
  className?: string;
  /** White throughout, for the navy menu sheet. */
  onAccent?: boolean;
}) {
  // The first paint happens on the server, so the initial value comes off the
  // server clock; it can be a minute behind the visitor's, hence
  // suppressHydrationWarning. The interval takes over once mounted.
  const [time, setTime] = useState(() => formatter.format(new Date()));

  useEffect(() => {
    const tick = () => setTime(formatter.format(new Date()));
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className={`flex w-[140px] flex-col gap-[2px] ${className}`}>
      <p className={`font-mono text-[14.147px] leading-normal tracking-[0.2829px] whitespace-nowrap ${onAccent ? "text-white" : "text-muted"}`}>
        Working Globally
      </p>
      <div className={`flex items-center gap-1.5 font-sans text-[16px] leading-normal font-semibold uppercase tabular-nums ${onAccent ? "text-white" : "text-strong"}`}>
        <span>{site.city}</span>
        <time suppressHydrationWarning>{time}</time>
      </div>
    </div>
  );
}
