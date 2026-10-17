import type { Metadata } from "next";
import { BottomBar } from "@/components/BottomBar";
import { LogoBrowser } from "@/components/LogoBrowser";

export const metadata: Metadata = {
  title: "Logo Design — Hyydesi Phan",
};

export default function LogoDesignPage() {
  return (
    // 110px is where Figma starts the headline; the nav floats over it.
    <main className="flex min-h-screen flex-col pt-[110px] max-md:pt-[150px]">
      <LogoBrowser />
      <BottomBar className="mt-[143px]" />
    </main>
  );
}
