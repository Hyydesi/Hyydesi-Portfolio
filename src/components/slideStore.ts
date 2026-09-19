import type { WorkStory } from "@/data/projects";

/**
 * Hands a switch between two project pages to the layer that slides one hero
 * across the other (SlideLayer). Like the plate's growth (growStore), the
 * layer lives in the site chrome so it outlasts the route change it ends in.
 */
export type Slide = {
  story: WorkStory;
  /** 1 when the next project comes in from the right, -1 from the left. */
  direction: 1 | -1;
};

type Listener = (slide: Slide) => void;
const listeners = new Set<Listener>();

export function startSlide(slide: Slide) {
  listeners.forEach((listener) => listener(slide));
}

export function onSlide(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
