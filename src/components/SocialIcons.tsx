import Image from "next/image";
import { type Social, socials } from "@/data/site";

/**
 * The social row. Some icons were exported from Figma as a complete card
 * (tile + glyph flattened into the SVG); the others are bare glyphs that need
 * their card drawn around them — the white rounded card by default, or
 * whatever `cardClassName` asks for (the menu's faint tile on its dark panel).
 */
export function SocialIcons({
  items = socials,
  className = "",
  gap = "gap-4",
  size = 56,
  cardClassName = "rounded-2xl border border-line bg-white",
}: {
  items?: Social[];
  className?: string;
  /** Figma spaces the row at 16px in the contact strip. */
  gap?: string;
  /** Each icon's side, in px. */
  size?: number;
  cardClassName?: string;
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
            className="relative shrink-0 transition-transform duration-200 hover:-translate-y-1"
            style={{ width: size, height: size }}
          >
            <Image src={social.card} alt="" fill sizes={`${Math.ceil(size)}px`} className="max-w-none" />
          </a>
        ) : (
          <a
            key={social.label}
            href={social.href}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={social.label}
            className={`relative shrink-0 transition-transform duration-200 hover:-translate-y-1 ${cardClassName}`}
            style={{ width: size, height: size }}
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
