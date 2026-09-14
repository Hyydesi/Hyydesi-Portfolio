"use client";

import { useEffect, useRef, useState } from "react";
import { idleColors, idleWords } from "@/data/site";

/**
 * The screensaver. Once the visitor has left the page alone for `IDLE_MS`, the
 * window goes black and a glowing word drifts across it on the diagonal,
 * bouncing off the edges the way the old DVD logo did. Every edge it hits
 * cuts it to a new colour, and now and then to a new word — both picked at
 * random, never the one it already is. Any movement, key, scroll or touch
 * clears it.
 *
 * It never starts while the intro or a page hand-over is covering the page,
 * and not at all under reduced motion. Time spent on another tab counts too:
 * come back after `IDLE_MS` or more away and the screensaver is already up;
 * come back sooner and the wait starts over.
 *
 * The drift runs off a ref, one transform per frame, so React only renders
 * when the colour or the word changes.
 */

const IDLE_MS = 30_000;
/** Drift speed per axis, as a share of the window's width per second. */
const SPEED = 0.2;
const MIN_SPEED = 110;
/** Chance that a bounce changes the word as well as the colour. */
const WORD_CHANCE = 0.35;
const FADE_MS = 600;
/** Pointer jitter below this many pixels isn't the visitor coming back. */
const MOVE_SLOP = 3;
/**
 * Pointer movement is ignored this long after the screensaver comes up. The
 * cursor finding its way back onto the page after a tab switch would
 * otherwise clear it before it is seen. Keys, clicks and scrolls still do.
 */
const GRACE_MS = 1200;

function pickOther<T>(list: readonly T[], current: T) {
  const rest = list.filter((item) => item !== current);
  return rest[Math.floor(Math.random() * rest.length)] ?? current;
}

type Phase = "off" | "on" | "leaving";

export function IdleScreen() {
  const [phase, setPhase] = useState<Phase>("off");
  const [word, setWord] = useState(idleWords[0]);
  const [color, setColor] = useState(idleColors[0]);
  const boxRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<Phase>("off");
  phaseRef.current = phase;

  // Watching for the visitor: arm a timer, and restart it on anything they do.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const root = document.documentElement;
    let timer = 0;
    let lastX = -1;
    let lastY = -1;
    let hiddenAt = 0;
    let shownAt = 0;

    const show = () => {
      const covered =
        root.dataset.intro === "playing" || root.dataset.pageTransition === "playing";
      if (covered) {
        arm();
        return;
      }
      shownAt = performance.now();
      setWord((w) => pickOther(idleWords, w));
      setColor((c) => pickOther(idleColors, c));
      setPhase("on");
    };

    const arm = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(show, IDLE_MS);
    };

    const wake = () => {
      if (phaseRef.current === "on") setPhase("leaving");
      arm();
    };

    // Chrome sends a mousemove when the page changes under a still cursor,
    // which would clear the screensaver the moment it appears.
    const onPointerMove = (event: PointerEvent) => {
      const moved =
        Math.abs(event.clientX - lastX) > MOVE_SLOP || Math.abs(event.clientY - lastY) > MOVE_SLOP;
      lastX = event.clientX;
      lastY = event.clientY;
      if (moved && performance.now() - shownAt > GRACE_MS) wake();
    };

    // While the tab is away the timer stands down; the time away is measured
    // instead, and decides what the visitor comes back to.
    const onVisibility = () => {
      if (document.hidden) {
        hiddenAt = performance.now();
        window.clearTimeout(timer);
        return;
      }
      // Some embedded browsers repeat "visible" without ever having hidden;
      // that isn't anyone coming back.
      if (!hiddenAt) return;
      if (performance.now() - hiddenAt >= IDLE_MS) show();
      else wake();
      hiddenAt = 0;
    };

    const events = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
    events.forEach((name) => window.addEventListener(name, wake, { passive: true }));
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    arm();

    return () => {
      window.clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, wake));
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (phase !== "leaving") return;
    const id = window.setTimeout(() => setPhase("off"), FADE_MS);
    return () => window.clearTimeout(id);
  }, [phase]);

  // The drift. Starts somewhere random, heading off on a random diagonal.
  const active = phase !== "off";
  useEffect(() => {
    const box = boxRef.current;
    if (!active || !box) return;

    // The overlay stops at the scrollbar, so bounce off that, not the window.
    const bounds = () => ({
      w: document.documentElement.clientWidth - box.offsetWidth,
      h: window.innerHeight - box.offsetHeight,
    });
    let { w, h } = bounds();
    let x = Math.random() * Math.max(0, w);
    let y = Math.random() * Math.max(0, h);
    let dx = Math.random() < 0.5 ? -1 : 1;
    let dy = Math.random() < 0.5 ? -1 : 1;
    let last = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      // A long gap means the tab was asleep; don't leap across the screen.
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      // Re-measured each frame: a new word changes the box's size.
      ({ w, h } = bounds());
      const speed = Math.max(MIN_SPEED, window.innerWidth * SPEED) * dt;
      x += dx * speed;
      y += dy * speed;

      let hit = false;
      if (x <= 0 || x >= w) {
        dx = x <= 0 ? 1 : -1;
        x = Math.min(Math.max(x, 0), Math.max(0, w));
        hit = true;
      }
      if (y <= 0 || y >= h) {
        dy = y <= 0 ? 1 : -1;
        y = Math.min(Math.max(y, 0), Math.max(0, h));
        hit = true;
      }
      if (hit && phaseRef.current === "on") {
        setColor((c) => pickOther(idleColors, c));
        if (Math.random() < WORD_CHANCE) setWord((current) => pickOther(idleWords, current));
      }

      box.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      frame = requestAnimationFrame(tick);
    };
    box.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active]);

  if (!active) return null;

  // Short words are set big, phrases smaller, as the reference does.
  const long = word.length > 8;

  return (
    <div
      aria-hidden
      className="idle-screen fixed inset-0 z-[80] cursor-none overflow-hidden bg-[#050505]"
      data-leaving={phase === "leaving" || undefined}
    >
      <div
        ref={boxRef}
        className="absolute top-0 left-0 rounded-2xl bg-black px-[0.5em] py-[0.15em] font-sans leading-none font-bold tracking-[-0.045em] whitespace-nowrap shadow-[0_0_28px_14px_#000] will-change-transform"
        style={{
          color,
          fontSize: long ? "clamp(28px, 3.4vw, 64px)" : "clamp(48px, 6.6vw, 124px)",
          textShadow: `-1px 0 rgb(255 40 60 / 0.55), 1px 0 rgb(40 110 255 / 0.45), 0 0 6px ${color}, 0 0 22px ${color}99`,
        }}
      >
        {word}
      </div>
    </div>
  );
}
