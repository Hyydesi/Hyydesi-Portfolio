import { FooterReveal } from "@/components/sections/FooterReveal";
import { HeroSection } from "@/components/sections/HeroSection";
import { HomeNarrative } from "@/components/sections/HomeNarrative";

export default function HomePage() {
  // The hero is passed in rather than imported by the narrative so it stays a
  // server component — the narrative only ever wraps it in a transform.
  return (
    <main>
      <HomeNarrative hero={<HeroSection />} />
      <FooterReveal />
    </main>
  );
}
