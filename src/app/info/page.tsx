import type { Metadata } from "next";
import { InfoAbout } from "@/components/sections/InfoAbout";

export const metadata: Metadata = {
  title: "Info — Hyydesi Phan",
};

export default function InfoPage() {
  return (
    <main>
      <InfoAbout />
    </main>
  );
}
