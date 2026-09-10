import type { Metadata } from "next";
import { BottomBar } from "@/components/BottomBar";
import { ShortViewer } from "@/components/ShortViewer";
import { shortEntries } from "@/data/projects";

export const metadata: Metadata = {
  title: "Short — Hyydesi Phan",
};

export default function ShortPage() {
  return (
    <main>
      <ShortViewer entries={shortEntries} />
      <BottomBar variant="fixed" />
    </main>
  );
}
