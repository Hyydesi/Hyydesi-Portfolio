"use client";

import { useState } from "react";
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

  return (
    <>
      <LoadingScreen />
      <Nav onOpenMenu={() => setMenuOpen(true)} />
      <MenuOverlay open={menuOpen} onClose={() => setMenuOpen(false)} />
      <PageTransition />
      <IdleScreen />
    </>
  );
}
