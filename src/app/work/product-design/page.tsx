import type { Metadata } from "next";
import { BottomBar } from "@/components/BottomBar";
import { ProductBrowser } from "@/components/ProductBrowser";

export const metadata: Metadata = {
  title: "Product Design — Hyydesi Phan",
};

export default function ProductDesignPage() {
  return (
    // 110px is where Figma starts the headline; the nav floats over it.
    <main className="flex min-h-screen flex-col pt-[110px] max-md:pt-[150px]">
      <ProductBrowser />
      <BottomBar className="mt-[143px]" />
    </main>
  );
}
