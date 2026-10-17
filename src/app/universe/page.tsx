import type { Metadata } from "next";
import { PlaygroundUniverse } from "@/components/PlaygroundUniverse";

export const metadata: Metadata = {
  title: "Universe — Hyydesi Phan",
};

export default function UniversePage() {
  return (
    <main>
      <PlaygroundUniverse />
    </main>
  );
}
