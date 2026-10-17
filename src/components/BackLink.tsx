"use client";

import Link from "next/link";
import { type ComponentProps, useEffect, useState } from "react";

/**
 * The pages of the site this tab has shown since it loaded, in order —
 * recorded by SiteChrome on every route change — so a link can know whether
 * there is a page of ours to go back to, and which.
 */
const shown: string[] = [];

export function notePageShown(path: string) {
  shown.push(path);
}

/** The page shown before this one, if this tab came here from one of ours. */
export function previousPage(): string | null {
  return shown.length > 1 ? shown[shown.length - 2] : null;
}

/**
 * A link back to wherever the reader came from on the site. Arrived from
 * another of our pages, it points there and is marked `data-back`, which
 * PageTransition reads to go back in the history rather than forward, so the
 * page before comes back as it was left; landed here first (a shared link, a
 * bookmark), it is simply a link to `href` rather than leave the site.
 */
export function BackLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  // Read after mounting: the server has no history to know it from.
  const [previous, setPrevious] = useState<string | null>(null);
  useEffect(() => setPrevious(previousPage()), []);
  return <Link href={previous ?? href} data-back={previous ? "" : undefined} {...props} />;
}
