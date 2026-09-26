import type { Metadata } from "next";
import { PlaygroundUniverse } from "@/components/PlaygroundUniverse";

export const metadata: Metadata = {
  title: "Playground — Hyydesi Phan",
};

export default function PlaygroundPage() {
  return (
    <main>
      <PlaygroundUniverse />
    </main>
  );
}
