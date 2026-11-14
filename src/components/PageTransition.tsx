"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { workServices } from "@/data/projects";
import { navLinks } from "@/data/site";
import { BLOCK_MS, BlockReveal } from "./BlockReveal";

/**
 * The hand-over between pages (Figma 198:20141).
 *
 * Following a link to another page doesn't cut: the window is first covered
 * by strips of navy, each drawn across from the left edge to the right a beat
 * after the one above it — the same movement the /work headlines use — until
 * together they are one solid sheet. The name of the page on its way comes up
 * in the bottom-left corner of that sheet with the headline block reveal, and
 * the route changes behind it. Once the new page is on screen and the name has
 * finished arriving, the sheet slides up off the page under a mask, its bottom
 * edge rising, and takes the name with it.
 *
 * While any of that is happening `data-page-transition="playing"` is set on
 * <html>. A page's own entrance waits for it to come down (see
 * `useIntroSettled`), so the /work reveal starts after the sheet has gone
 * rather than playing unseen underneath it.
 *
 * Only plain clicks on links to a different page of this site are taken over.
 * Hash links on the current page, other sites, new tabs, downloads, the back
 * button and reduced motion all behave as they always did — and so does a
 * move between /work's tabs (Case study, Logo design…), which is the same page
 * under another heading rather than somewhere new.
 */

/** /work and its service pages, between which a click is just a change of tab. */
const WORK_TABS = new Set(workServices.map((service) => service.href));

/**
 * How many strips the cover is drawn in, and their timing: quick, since the
 * click is held until it is drawn.
 */
const STRIPS = 6;
const STRIP_MS = 380;
const STRIP_STAGGER = 40;
const COVER_MS = STRIP_MS + (STRIPS - 1) * STRIP_STAGGER;

/** The least the new page gets to paint under the sheet before it lifts. */
const SETTLE_MS = 150;
/**
 * A beat the sheet holds once the name is up, so the face gets to pull a few
 * of its faces before it goes.
 */
const HOLD_MS = 700;
/** How long the sheet takes to slide away. */
const REVEAL_MS = 750;
/** If the route never lands, lift the sheet anyway rather than strand the reader. */
const GIVE_UP_MS = 6000;

type Phase = "idle" | "covering" | "covered" | "revealing";

/** The face that comes up with the name (an animated WebP of Figma's GIF). */
const FACE = "/assets/loading-face.webp";

/** What the sheet calls a page: the nav's own label for it, or its last path segment. */
function pageName(pathname: string) {
  if (pathname === "/") return "home";
  const link = navLinks.find((l) => !l.href.includes("#") && l.href === pathname);
  if (link) return link.label;
  const segment = pathname.split("/").filter(Boolean).at(-1) ?? "";
  return decodeURIComponent(segment).replace(/[-_]+/g, " ");
}

export function PageTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  const [name, setName] = useState("");
  const phaseRef = useRef<Phase>("idle");
  const target = useRef<URL | null>(null);
  /** How many steps back in the history the run goes (a BackLink), or 0 to go forward. */
  const goingBack = useRef(0);
  /** When the name will have finished arriving; the sheet holds at least until then. */
  const nameDoneAt = useRef(0);

  phaseRef.current = phase;

  // The face is fetched once the page is idle, so it is ready for the first
  // hand-over instead of popping in late on it.
  useEffect(() => {
    const load = () => {
      const img = new Image();
      img.src = FACE;
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(load, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(load, 2000);
    return () => window.clearTimeout(id);
  }, []);

  // Take over plain clicks on links to another page of the site. Listening in
  // the capture phase gets there before Next's own link handler, which stands
  // down when it finds the event already handled.
  //
  // The page on its way is fetched as soon as a link is pointed at or pressed,
  // so it is ready by the time the cover is drawn rather than only asked for
  // then.
  useEffect(() => {
    const fetched = new Set<string>();
    const prefetch = (e: Event) => {
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (!link || !link.href) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
      const key = url.pathname + url.search;
      if (fetched.has(key)) return;
      fetched.add(key);
      router.prefetch(key);
    };
    document.addEventListener("pointerover", prefetch, { passive: true });
    document.addEventListener("pointerdown", prefetch, { passive: true, capture: true });
    return () => {
      document.removeEventListener("pointerover", prefetch);
      document.removeEventListener("pointerdown", prefetch, { capture: true });
    };
  }, [router]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (!link || !link.href) return;
      if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return;
      // A project's strip slides between projects instead (see SlideLayer).
      if (link.hasAttribute("data-slide")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return;
      if (WORK_TABS.has(url.pathname) && WORK_TABS.has(window.location.pathname)) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      e.preventDefault();
      if (phaseRef.current !== "idle") return;
      router.prefetch(url.pathname + url.search);
      target.current = url;
      goingBack.current = link.hasAttribute("data-back") ? Number(link.getAttribute("data-back")) || 1 : 0;
      setName(pageName(url.pathname));
      setPhase("covering");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  // The flag pages wait on, up for the whole run.
  useEffect(() => {
    const root = document.documentElement;
    if (phase === "idle") delete root.dataset.pageTransition;
    else root.dataset.pageTransition = "playing";
  }, [phase]);

  useEffect(
    () => () => {
      delete document.documentElement.dataset.pageTransition;
    },
    [],
  );

  // Covered: the name starts arriving, and the route changes behind it.
  useEffect(() => {
    if (phase !== "covering") return;
    const id = window.setTimeout(() => {
      nameDoneAt.current = performance.now() + BLOCK_MS;
      const url = target.current;
      if (goingBack.current) window.history.go(-goingBack.current);
      else if (url) router.push(url.pathname + url.search + url.hash);
      setPhase("covered");
    }, COVER_MS);
    return () => window.clearTimeout(id);
  }, [phase, router]);

  // Arrived: once the page has had a moment to paint and the name is up, lift
  // the sheet.
  useEffect(() => {
    if (phase !== "covered") return;
    const arrived = target.current?.pathname === pathname;
    const wait = arrived
      ? Math.max(SETTLE_MS, nameDoneAt.current + HOLD_MS - performance.now())
      : GIVE_UP_MS;
    const id = window.setTimeout(() => setPhase("revealing"), wait);
    return () => window.clearTimeout(id);
  }, [phase, pathname]);

  useEffect(() => {
    if (phase !== "revealing") return;
    const id = window.setTimeout(() => setPhase("idle"), REVEAL_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  if (phase === "idle") return null;

  const lifting = phase === "revealing" ? { animation: `page-reveal ${REVEAL_MS}ms both` } : undefined;

  return (
    <div aria-hidden className="fixed inset-0 z-[70] cursor-wait [container-type:inline-size]">
      {phase === "covering" ? (
        Array.from({ length: STRIPS }, (_, i) => (
          <div
            key={i}
            className="absolute inset-x-0 bg-navy"
            style={{
              top: `${(i * 100) / STRIPS}%`,
              // A pixel of overlap, so no hairline of page shows between strips.
              height: `calc(${100 / STRIPS}% + 1px)`,
              animation: `page-strip ${STRIP_MS}ms ${i * STRIP_STAGGER}ms both`,
            }}
          />
        ))
      ) : (
        <div className="absolute inset-0 bg-navy" style={lifting} />
      )}

      {/* The page on its way (198:20583) — 120px, white, bottom left. Mounted
          with the strips so its lines are measured by the time it plays, and
          clipped with the sheet so it leaves with it. Anchored by its left
          edge rather than centred as in the file, so a longer name runs on
          across the sheet instead of off its left side. */}
      <div className="absolute inset-0" style={lifting}>
        <p className="absolute top-[74.267%] left-[4.375cqw] font-display text-[max(56px,8.333cqw)] leading-none whitespace-nowrap text-white">
          <BlockReveal text={name} play={phase !== "covering"} barClassName="bg-white" />
        </p>

        {/* The chibi face (635:36102), pulling faces on a loop, bottom right:
            260 wide, 56 in from the right edge, dropped so the face itself
            (under the beanie) sits on the name's line and the chin hangs a
            little below it. It pops up as the name starts arriving. Below
            `lg` the name can run under it, so it stands just above the name
            instead. */}
        <img
          src={FACE}
          alt=""
          width={430}
          height={406}
          className={`absolute top-[calc(74.267%-118px)] right-4 w-[112px] origin-bottom lg:top-[calc(74.267%-5.578cqw)] lg:right-[3.889cqw] lg:w-[18.056cqw] ${
            phase === "covering" ? "opacity-0" : "page-face"
          }`}
        />
      </div>
    </div>
  );
}
