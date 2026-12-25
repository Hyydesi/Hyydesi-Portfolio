import { useEffect, useState } from "react";

/**
 * Where the site draws the desktop frame, as a media query: a window at least
 * 1024 wide *and* no taller than it is wide. An iPad Pro held upright is 1024
 * wide but a third taller again, and the 1440×750 frames left most of it
 * empty with their type shrunk to match; it gets the tablet's layout, as every
 * upright tablet does. The same query is what `lg:` means in the classes
 * (globals.css), so the two always agree.
 */
export const STAGE = "(min-width: 64rem) and (min-aspect-ratio: 1/1)";

/** Below this a window is a phone's: what `md:` starts from (globals.css). An iPad mini upright is 744. */
export const PHONE = "(max-width: 743.98px)";

/**
 * The desktop frame under a mouse. A tablet held sideways has the frame too,
 * but a finger can neither hover nor nudge the page back up for the menu.
 */
export const MOUSE_STAGE = `${STAGE} and (pointer: fine)`;

/** The tablet's own layout, what `tab:` means in the classes (globals.css). */
export const TABLET = `(min-width: 46.5rem) and (not (${STAGE}))`;

function useQuery(media: string, assumed = true) {
  const [matches, setMatches] = useState(assumed);
  useEffect(() => {
    const query = window.matchMedia(media);
    const update = () => setMatches(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [media]);
  return matches;
}

/** Whether the window has the desktop frame. Taken for one until it is known. */
export const useStage = () => useQuery(STAGE);

/** And whether it has it under a mouse. */
export const useMouseStage = () => useQuery(MOUSE_STAGE);

/** Whether the window has the tablet's layout. Taken not to until it is known. */
export const useTablet = () => useQuery(TABLET, false);

/** The tablet's layout in a window no wider than it is tall: an iPad held upright. */
export const UPRIGHT = `${TABLET} and (max-aspect-ratio: 1/1)`;
export const useUpright = () => useQuery(UPRIGHT, false);
