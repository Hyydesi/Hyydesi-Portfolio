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
 */
const pages: string[] = [];
let at = -1;
/** Where the browser's last back or forward went, until the route change it causes is noted. */
let popped: string | null = null;

if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    popped = window.location.pathname;
  });
}

export function notePageShown(path: string) {
  if (popped === path) {
    popped = null;
    // One step on, or any number back (BackLink can step back over several),
    // or further on: the nearest place this page sits, that way round.
    const found =
      pages[at + 1] === path ? at + 1 : at > 0 ? pages.lastIndexOf(path, at - 1) : -1;
    const ahead = found < 0 ? pages.indexOf(path, at + 1) : found;
    if (ahead >= 0) {
      at = ahead;
      return;
    }
  }
  // A new page: whatever was ahead of this one is dropped, as the browser does.
  pages.length = at + 1;
  pages.push(path);
  at += 1;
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
export function BackLink({
  href,
  overProjects = false,
  ...props
}: ComponentProps<typeof Link> & {
  href: string;
  /** Step back over any projects gone through on the way to this one. */
  overProjects?: boolean;
}) {
  // Read after mounting: the server has no history to know it from.
  const [previous, setPrevious] = useState<{ path: string; steps: number } | null>(null);
  useEffect(() => setPrevious(behind(overProjects)), [overProjects]);
  return (
    <Link
      href={previous?.path ?? href}
      data-back={previous ? previous.steps : undefined}
      {...props}
    />
  );
}
