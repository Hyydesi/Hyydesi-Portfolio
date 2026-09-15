"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { GrowLayer } from "./GrowLayer";
import { IdleScreen } from "./IdleScreen";
import { LoadingScreen } from "./LoadingScreen";
import { MenuOverlay } from "./MenuOverlay";
import { Nav } from "./Nav";
import { PageTransition } from "./PageTransition";

/**
 * Nav, full-screen menu, the first-visit intro and the hand-over between
 * pages — the shell every route shares.
 */
export function SiteChrome() {
  const [menuOpen, setMenuOpen] = useState(false);
  // A project page (Figma 209:20780) is drawn without the nav: its hero runs
  // edge to edge with the project's name and thumbnails where the nav would be.
  const onProject = usePathname().startsWith("/work/");

  return (
    <>
      <LoadingScreen />
      {onProject ? null : <Nav onOpenMenu={() => setMenuOpen(true)} />}
      <MenuOverlay open={menuOpen} onClose={() => setMenuOpen(false)} />
      <PageTransition />
      <GrowLayer />
      <IdleScreen />
    </>
  );
}
