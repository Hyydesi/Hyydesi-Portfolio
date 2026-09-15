import type { WorkStory } from "@/data/projects";

/**
 * Hands a plate from Home to the layer that grows it into its project page
 * (GrowLayer). That layer lives in the site chrome rather than on Home so that
 * it outlasts the route change it ends in: Home is gone by the time the page
 * underneath is ready to be shown, and the picture has to stay on screen
 * through the swap.
 */
export type Grow = {
  story: WorkStory;
  /** The plate's box on screen at the moment it set off. */
  rect: { top: number; left: number; width: number; height: number };
  /**
   * Where the picture sat inside it — ParallaxImage's layer, taller than the
   * plate and part-way through its drift — as fractions of the plate's height,
   * so the growth starts from exactly the framing that was on screen.
   */
  layer: { top: number; height: number };
};

type Listener = (grow: Grow) => void;
const listeners = new Set<Listener>();

export function startGrow(grow: Grow) {
  listeners.forEach((listener) => listener(grow));
}

export function onGrow(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
