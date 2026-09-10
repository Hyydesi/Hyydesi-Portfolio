import { site } from "@/data/site";
import { SocialIcons } from "./SocialIcons";

/**
 * "let's talk" + socials strip, 136px tall in the design (40px vertical padding
 * around the 56px icons).
 *
 * `variant="fixed"` pins it to the viewport — used on the one-page scroll home
 * and on /short, where every frame in Figma carries the bar at the bottom of
 * the screen. `variant="static"` drops it at the end of a long document (/work).
 */
export function BottomBar({
  variant = "static",
  className = "",
}: {
  variant?: "fixed" | "static";
  className?: string;
}) {
  return (
    <div
      className={[
        // Pinned only where a frame really is one screen tall. Below lg the
        // sections outgrow the viewport, so a floating bar would sit on top of
        // the content instead of under it.
        variant === "fixed"
          ? "relative w-full lg:fixed lg:bottom-0 lg:left-0 lg:z-30 lg:w-full"
          : "relative w-full",
        "flex flex-wrap items-center justify-between gap-6 px-6 py-10",
        className,
      ].join(" ")}
    >
      <div className="flex w-[217px] flex-col gap-1 font-mono text-[14px] tracking-[0.28px] uppercase [word-break:break-word]">
        <span className="text-grey">let’s talk</span>
        <a href={`mailto:${site.email}`} className="text-graphite hover:text-navy">
          {site.email}
        </a>
      </div>
      <SocialIcons />
    </div>
  );
}
