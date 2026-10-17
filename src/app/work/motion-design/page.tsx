import type { Metadata } from "next";
import { BottomBar } from "@/components/BottomBar";
import { MotionBrowser } from "@/components/MotionBrowser";

export const metadata: Metadata = {
  title: "Motion Design — Hyydesi Phan",
};

export default function MotionDesignPage() {
  return (
    // 110px is where Figma starts the headline; the nav floats over it.
    <main className="flex min-h-screen flex-col pt-[110px] max-md:pt-[150px]">
      <MotionBrowser />
      <BottomBar className="mt-[143px]" />
    </main>
  );
}
