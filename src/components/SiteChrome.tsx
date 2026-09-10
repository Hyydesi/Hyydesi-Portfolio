"use client";

import { useState } from "react";
import { LoadingScreen } from "./LoadingScreen";
import { MenuOverlay } from "./MenuOverlay";
import { Nav } from "./Nav";

/** Nav, full-screen menu and the first-visit intro — the shell every route shares. */
export function SiteChrome() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <LoadingScreen />
      <Nav onOpenMenu={() => setMenuOpen(true)} />
      <MenuOverlay open={menuOpen} onClose={() => setMenuOpen(false)} />
    </>
  );
}
