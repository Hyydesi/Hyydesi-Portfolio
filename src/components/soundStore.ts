/**
 * Whether the reader has muted the UI sounds (UiSounds), shared with the nav's
 * toggle that shows it. Only the choice is kept here: the sounds also wait for
 * the first press, which browsers require, but that is not the reader muting.
 */
const KEY = "hyy-sound-muted";

type Listener = () => void;
const listeners = new Set<Listener>();
let muted: boolean | null = null;

export function isMuted() {
  if (muted === null) {
    try {
      muted = localStorage.getItem(KEY) === "true";
    } catch {
      muted = false;
    }
  }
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
