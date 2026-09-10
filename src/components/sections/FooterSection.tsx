import Image from "next/image";
import Link from "next/link";
import { reels, site } from "@/data/site";

const footerLinks = [
  { label: "Home", href: "/#home" },
  { label: "works", href: "/work" },
  { label: "About", href: "/#about" },
  { label: "contact", href: "/#contact" },
];

export function FooterSection() {
  return (
    <section
      id="contact"
      className="relative flex min-h-screen flex-col justify-between pt-[104px] pb-[136px]"
    >
      <div className="flex flex-col gap-20 px-6">
        <div className="flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-end">
          <nav className="flex flex-col gap-[14px] font-mono text-[16px] tracking-[0.32px] whitespace-nowrap text-ink uppercase">
            {footerLinks.map((link) => (
              <Link key={link.label} href={link.href} className="hover:text-navy">
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex h-full max-w-[664px] flex-col justify-between gap-[42px] font-mono text-[20px] leading-[1.38] tracking-[-0.4px]">
            <p className="text-grey">{site.introShort}</p>
            <a href={`mailto:${site.email}`} className="text-graphite hover:text-navy">
              {site.email}
            </a>
          </div>
        </div>

        {/* Sized by width (aspect-ratio) instead of a fixed height, so the
            wordmark always scales up to fill the card's full width. */}
        <div className="relative aspect-[1377/161.23] w-full">
          <Image
            src="/assets/wordmark-hyydesi.svg"
            alt="HYYDESI"
            fill
            sizes="100vw"
            className="object-contain object-left"
          />
        </div>
      </div>

      {/* Auto-scrolling reel: the track is the image set duplicated twice so
          the loop has no seam, animated right-to-left and paused on hover so
          it doesn't fight a user trying to look at one shot. */}
      <div className="group mt-[42px] overflow-hidden px-6">
        <div className="animate-[marquee-left_14s_linear_infinite] flex w-max gap-2 group-hover:[animation-play-state:paused]">
          {[...reels, ...reels].map((src, i) => (
            <div
              key={`${src}-${i}`}
              className="relative h-[220px] w-[420px] shrink-0 overflow-hidden bg-[#d9d9d9]"
            >
              <Image
                src={src}
                alt=""
                fill
                sizes="420px"
                className="object-cover"
                priority={i === 0}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
