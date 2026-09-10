import type { Metadata } from "next";
import { BottomBar } from "@/components/BottomBar";
import { WorkGrid } from "@/components/WorkGrid";

export const metadata: Metadata = {
  title: "All Projects — Hyydesi Phan",
};

export default function WorkPage() {
  return (
    <main className="flex min-h-screen flex-col pt-[186px]">
      <div className="flex flex-col gap-[30px] px-6">
        <h1 className="max-w-[488px] font-display text-[48px] leading-[45px] tracking-[-0.96px] text-graphite">
          All Projects
        </h1>
        <WorkGrid />
      </div>
      <BottomBar className="mt-[143px]" />
    </main>
  );
}
