import Image from "next/image";
import { type Social, socials } from "@/data/site";

/**
 * The 56×56 social row. Two of the four icons were exported from Figma as a
 * complete card (border + glyph flattened into the SVG); the other two are bare
 * glyphs that need the white rounded card drawn around them.
 */
export function SocialIcons({
  items = socials,
  className = "",
  gap = "gap-4",
}: {
  items?: Social[];
  className?: string;
  /** Figma spaces the row at 12px in the menu and 16px in the contact strip. */
  gap?: string;
}) {
  return (
    <div className={`flex items-center ${gap} ${className}`}>
      {items.map((social) =>
        social.card ? (
          <a
            key={social.label}
            href={social.href}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={social.label}
            className="relative size-[56px] shrink-0 transition-transform duration-200 hover:-translate-y-1"
          >
            <Image src={social.card} alt="" fill sizes="56px" className="max-w-none" />
          </a>
        ) : (
          <a
            key={social.label}
            href={social.href}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={social.label}
            className="relative size-[56px] shrink-0 rounded-2xl border border-line bg-white transition-transform duration-200 hover:-translate-y-1"
          >
            <span
              className="absolute top-1/2 left-1/2 block -translate-x-1/2 -translate-y-1/2 overflow-hidden"
              style={{ width: social.glyphWidth, height: social.glyphHeight }}
            >
              <Image
                src={social.glyph!}
                alt=""
                fill
                sizes="32px"
                className="max-w-none"
              />
            </span>
          </a>
        ),
      )}
    </div>
  );
}
