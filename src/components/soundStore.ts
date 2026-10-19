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
