import { BottomBar } from "@/components/BottomBar";
import { FooterSection } from "@/components/sections/FooterSection";
import { HeroSection } from "@/components/sections/HeroSection";
import { IntroSection } from "@/components/sections/IntroSection";
import { KeyProjectsSection } from "@/components/sections/KeyProjectsSection";
import { SkillsSection } from "@/components/sections/SkillsSection";

export default function HomePage() {
  return (
    <main>
      <HeroSection />
      <IntroSection />
      <SkillsSection />
      <KeyProjectsSection />
      <FooterSection />
      {/* The redesigned Home frame has no pinned contact strip — the nav now
          carries the email — so the bar closes the document instead. */}
      <BottomBar />
    </main>
  );
}
