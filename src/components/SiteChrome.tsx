"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { workServices } from "@/data/projects";
import { BackgroundMusic } from "./BackgroundMusic";
import { GrowLayer } from "./GrowLayer";
import { IdleScreen } from "./IdleScreen";
import { LoadingScreen } from "./LoadingScreen";
import { MenuOverlay } from "./MenuOverlay";
import { notePageShown } from "./BackLink";
import { InfoNav, MobileBar, Nav, ProjectNav } from "./Nav";
import { PageTransition } from "./PageTransition";
import { ScrollRail } from "./ScrollRail";
import { SlideLayer } from "./SlideLayer";
import { Tracker } from "./Tracker";
import { UiSounds } from "./UiSounds";

/**
 * Nav, full-screen menu, the first-visit intro and the hand-over between
 * pages — the shell every route shares.
 */
export function SiteChrome() {
  const [menuOpen, setMenuOpen] = useState(false);
  // Opening and closing included: the nav stays compact for as long as the
  // menu is on screen at all.
  const [menuShown, setMenuShown] = useState(false);
  // A project page (Figma 209:20780) is drawn without the nav: its hero runs
  // edge to edge with the project's name and thumbnails where the nav would be.
  // The service pages live under /work/ too — they are the work list under
  // another heading, and keep the nav — so they are named out of it.
  const path = usePathname();
  // Counted for BackLink, which goes back only when there is a page of ours to
  // go back to.
  useEffect(() => {
    notePageShown(path);
  }, [path]);
  const onService = workServices.some((service) => service.href === path);
  const onProject = path.startsWith("/work/") && !onService;
  // /info (Figma 596:26965) draws its own header: the name and the index.
  const onInfo = path === "/info";
  // Inside the dashboard's page previews: no screensaver, music or UI sounds.
  const [embedded, setEmbedded] = useState(false);
  useEffect(() => {
    setEmbedded(window.self !== window.top);
  }, []);

  // The dashboard is a tool, not a page of the portfolio.
  if (path.startsWith("/dashboard")) return null;

  return (
    <>
      <LoadingScreen />
      {onProject || onInfo ? null : (
        <Nav
          onOpenMenu={() => setMenuOpen(true)}
          tuckOnScroll={onService}
          menuShown={menuShown}
        />
      )}
      {/* /info and the project pages draw their own headers, but on a phone
          they still have the pill at the foot (MobileBar), the way around the
          site from anywhere on it. */}
      {onProject || onInfo ? <MobileBar onOpenMenu={() => setMenuOpen(true)} /> : null}
      {/* A project page has no nav until the reader heads back up it. */}
      {onProject ? <ProjectNav onOpenMenu={() => setMenuOpen(true)} menuShown={menuShown} /> : null}
      {/* On the stage /info's index runs right across the top (Figma
          596:26965), where the pill would stand, so there it gives way. */}
      {onInfo ? (
        <div className="lg:hidden">
          <InfoNav onOpenMenu={() => setMenuOpen(true)} menuShown={menuShown} />
        </div>
      ) : null}
      <MenuOverlay open={menuOpen} onClose={() => setMenuOpen(false)} onShownChange={setMenuShown} />
      <PageTransition />
      <GrowLayer />
      <SlideLayer />
      {embedded ? null : <IdleScreen />}
      <ScrollRail />
      {embedded ? null : <UiSounds />}
      {embedded ? null : <BackgroundMusic />}
      <Tracker />
    </>
  );
}
