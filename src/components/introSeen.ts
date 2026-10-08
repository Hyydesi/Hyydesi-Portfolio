/**
 * The loading screen plays once a session: the first full load in a tab gets
 * the whole intro, and a refresh or another full load after it goes straight
 * to the page.
 *
 * Whether to skip has to be settled before the first paint, since the screen
 * is rendered up from the server to be the first thing seen. So a tiny script
 * in <head> (INTRO_SEEN_SCRIPT) reads the session and marks <html> with
 * `data-intro-seen`, a CSS rule keeps the screen from ever showing, and
 * LoadingScreen reads the same mark to stand down.
 *
 * A plain module, not a client one, so the server layout gets the values.
 */
export const INTRO_SEEN_KEY = "hyy-intro-seen";

export const INTRO_SEEN_SCRIPT = `try{if(sessionStorage.getItem("${INTRO_SEEN_KEY}"))document.documentElement.setAttribute("data-intro-seen","")}catch(e){}`;

export function introSeen() {
  return document.documentElement.hasAttribute("data-intro-seen");
}

export function markIntroSeen() {
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {}
}
