"use client";

import Link from "next/link";
import { type ComponentProps, useEffect, useState } from "react";
import { workStories } from "@/data/projects";

/**
 * The pages of the site this tab has been through, kept the way the browser
 * keeps its history — recorded by SiteChrome on every route change — so a
 * link can know whether there is a page of ours behind this one, which, and
 * how many steps back it is.
 *
 * A route change that comes from the browser's own back or forward (a
 * popstate) moves the place in the list instead of adding to it, so going
 * back and then on again doesn't leave pages in it that are no longer behind.
 *
 * It is kept in the tab's session storage too, as the browser keeps its
 * history across a reload: otherwise a page reloaded (or reloaded by the dev
 * server) would forget there was anything behind it, and its way back would
 * open Home afresh on the hero instead of going back to where the reader was.
 */
const KEY = "site-pages";
let pages: string[] = [];
let at = -1;
/** Where the browser's last back or forward went, until the route change it causes is noted. */
let popped: string | null = null;
/** Whether the next page noted is the one this document was loaded on. */
let loaded = true;
/**
 * The page this document was loaded on, if the browser's back or forward
 * loaded it (a page reloaded since, so going back loads it whole), until taken.
 */
let loadedBack: string | null = null;

/**
 * Where the browser's last back or forward went, kept until a page asks
 * (`arrivedBack`). Listened for here, in the layout, rather than by the page
 * itself, whose code may only arrive after the back has already happened.
 */
let lastPop: string | null = null;

/**
 * Whether the reader has just come to `path` by the browser's back or forward
 * — within the page, or by one that loaded this document on it (a page
 * reloaded since, so going back loads it whole). Answered once.
 */
export function arrivedBack(path: string) {
  const hit = lastPop === path || loadedBack === path;
  lastPop = null;
  loadedBack = null;
  return hit;
}

const navigationType = () =>
  (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;

const save = () => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ pages, at }));
  } catch {}
};

if (typeof window !== "undefined") {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (saved && Array.isArray(saved.pages) && Number.isInteger(saved.at) && saved.at < saved.pages.length) {
      pages = saved.pages;
      at = saved.at;
    }
  } catch {}
  if (navigationType() === "back_forward") loadedBack = window.location.pathname;
  window.addEventListener("popstate", () => {
    popped = window.location.pathname;
    lastPop = window.location.pathname;
    loadedBack = null;
  });
}

export function notePageShown(path: string) {
  // Past the page the document was loaded on, that load no longer counts;
  // and a page come to any way but back, nor does an earlier back.
  if (!loaded) loadedBack = null;
  if (popped !== path) lastPop = null;
  if (loaded) {
    loaded = false;
    // The page this document was loaded on: a reload of the page we were on
    // keeps its place, and the browser's back or forward to a page loaded
    // whole moves to it, rather than either counting as a new page.
    const nav = navigationType();
    if (nav === "reload" && pages[at] === path) return;
    if (nav === "back_forward") {
      const found = pages[at - 1] === path ? at - 1 : pages[at + 1] === path ? at + 1 : -1;
      if (found >= 0) {
        at = found;
        save();
        return;
      }
    }
  }
  if (popped === path) {
    popped = null;
    // One step on, or any number back (BackLink can step back over several),
    // or further on: the nearest place this page sits, that way round.
    const found =
      pages[at + 1] === path ? at + 1 : at > 0 ? pages.lastIndexOf(path, at - 1) : -1;
    const ahead = found < 0 ? pages.indexOf(path, at + 1) : found;
    if (ahead >= 0) {
      at = ahead;
      save();
      return;
    }
  }
  // The page we were already on, opened again: the browser replaces its
  // place in the history rather than adding one, and so does the list.
  if (pages[at] === path) return;
  // A new page: whatever was ahead of this one is dropped, as the browser does.
  pages.length = at + 1;
  pages.push(path);
  at += 1;
  save();
}

const PROJECTS = new Set(workStories.map((story) => `/work/${story.slug}`));

/**
 * The page of ours to go back to from this one, and how many steps back it is
 * — stepping over the projects, when `overProjects`, so a run of projects
 * gone through one after another leads back to where the reader came into it.
 */
function behind(overProjects: boolean): { path: string; steps: number } | null {
  let j = at - 1;
  while (j >= 0 && overProjects && PROJECTS.has(pages[j])) j -= 1;
  return j >= 0 ? { path: pages[j], steps: at - j } : null;
}

/**
 * A link back to wherever the reader came from on the site. With a page of
 * ours behind, it points there and is marked `data-back` with the number of
 * steps, which PageTransition reads to go back in the history rather than
 * forward, so that page comes back as it was left; with none (a shared link,
 * a bookmark), it is simply a link to `href` rather than leave the site.
 */
/** What a page of ours is called in "Back to …". */
const PAGE_NAMES: [string, string][] = [
  ["/work", "Work"],
  ["/info", "About"],
  ["/universe", "Universe"],
];
function pageName(path: string) {
  const hit = PAGE_NAMES.find(([root]) => path === root || path.startsWith(`${root}/`));
  return hit ? hit[1] : "Home";
}

/**
 * A BackLink that says where it goes: "Back to Home" when the reader came
 * from Home (or landed here), "Back to Work" from the work pages, and so on.
 * It waits unseen until it knows, so it never reads one place and then turns
 * into another.
 */
export function BackLine({
  href,
  overProjects = false,
  className,
}: {
  href: string;
  overProjects?: boolean;
  className?: string;
}) {
  const [previous, setPrevious] = useState<{ path: string; steps: number } | null | undefined>(undefined);
  useEffect(() => setPrevious(behind(overProjects)), [overProjects]);
  const to = previous?.path ?? href;
  return (
    <Link
      href={to}
      data-back={previous ? previous.steps : undefined}
      className={className}
      style={{ opacity: previous === undefined ? 0 : undefined }}
    >
      Back to {pageName(to)}
    </Link>
  );
}

export function BackLink({
  href,
  overProjects = false,
  readAgain,
  ...props
}: ComponentProps<typeof Link> & {
  href: string;
  /** Step back over any projects gone through on the way to this one. */
  overProjects?: boolean;
  /** For a link that outlives the page it is on: what is behind is read again whenever this changes. */
  readAgain?: unknown;
}) {
  // Read after mounting: the server has no history to know it from.
  const [previous, setPrevious] = useState<{ path: string; steps: number } | null>(null);
  useEffect(() => setPrevious(behind(overProjects)), [overProjects, readAgain]);
  return (
    <Link
      href={previous?.path ?? href}
      data-back={previous ? previous.steps : undefined}
      {...props}
    />
  );
}
