/// <reference lib="webworker" />
/**
 * Meshes the heart's distance field off the main thread — it takes a second
 * or two — and hands the buffers back without copying them.
 */
import { buildHeart } from "./heartField";

self.onmessage = (e: MessageEvent<{ h: number }>) => {
  const out = buildHeart(e.data.h);
  (self as unknown as DedicatedWorkerGlobalScope).postMessage(out, [
    out.position.buffer,
    out.normal.buffer,
    out.ao.buffer,
    out.index.buffer,
  ]);
};
