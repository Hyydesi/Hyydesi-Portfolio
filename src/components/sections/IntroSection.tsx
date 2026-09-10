import { site } from "@/data/site";

export function IntroSection() {
  return (
    <section
      id="about"
      className="relative flex min-h-screen items-center justify-center px-6 pt-[72px] pb-[136px]"
    >
      <p className="w-full max-w-[790px] text-center font-hand text-[22px] leading-[1.6] tracking-[-0.64px] text-graphite sm:text-[32px] [word-break:break-word]">
        {site.intro}
      </p>
    </section>
  );
}
