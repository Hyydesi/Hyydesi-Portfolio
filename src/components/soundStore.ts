/**
 * Whether the reader has muted the UI sounds and the music (UiSounds,
 * BackgroundMusic), shared with the nav's toggle that shows it. Only the
 * choice is kept here: the sounds also wait for the first press, which
 * browsers require, but that is not the reader muting.
 *
 * Every visit starts with the sound on; a mute holds for the rest of the
 * visit. It is still written to localStorage, but only so other open tabs of
 * the site hear about it (below), not to carry it into the next visit.
 */
const KEY = "hyy-sound-muted";

type Listener = () => void;
const listeners = new Set<Listener>();
let muted = false;

export function isMuted() {
  return muted;
}

export function setMuted(next: boolean) {
  muted = next;
  try {
    localStorage.setItem(KEY, String(next));
  } catch {}
  listeners.forEach((listener) => listener());
}

/**
 * Whether the sound is on but can't be heard yet: a browser won't let a page
 * sound until the reader has pressed something on it, and a scroll doesn't
 * count. Until the music has actually started, the nav's toggle shows the
 * sound as off, and a press on the toggle then means "on", not "off"
 * (UiSounds) — it showed the bars moving over silence, and the press that
 * should have started the music muted it instead.
 */
let waiting = true;

export function isWaiting() {
  return waiting;
}

export function setWaiting(next: boolean) {
  if (waiting === next) return;
  waiting = next;
  listeners.forEach((listener) => listener());
}

/** What the toggle shows: nothing to hear, muted or still waiting. */
export function isSilent() {
  return muted || waiting;
}

export function onMuted(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Another tab of the site muting or unmuting: follow it, so a tab left open
// behind doesn't carry on playing after the reader has switched sound off.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    muted = e.newValue === "true";
    listeners.forEach((listener) => listener());
  });
}
