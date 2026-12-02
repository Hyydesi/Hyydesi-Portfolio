import type { Metadata } from "next";
import { InfoHero } from "@/components/sections/InfoHero";

export const metadata: Metadata = {
  title: "Info — Hyydesi Phan",
};

export default function InfoPage() {
  return (
    <main>
      <InfoHero />
    </main>
  );
}
