"use client";

import { useEffect } from "react";
import { isMuted, setMuted } from "./soundStore";

/** Five taps, one picked at random per hover so a run along a list doesn't drone. */
const TAPS = ["tap_01", "tap_02", "tap_03", "tap_04", "tap_05"];
const VOLUME = 0.15;

/** What counts as something to hover or press. */
const INTERACTIVE = [
  "button",
  "a[href]",
  "input:not([type='hidden'])",
  "select",
  "textarea",
  "summary",
  "[role='button']",
  "[role='link']",
  "[data-sound]",
].join(",");

function interactive(target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  const el = target.closest(INTERACTIVE);
  if (!el || el.closest("[inert], [aria-disabled='true']") || el.matches(":disabled")) return null;
  return el;
}

/**
 * UI sounds from SND (snd.dev, kit 01): a tap on hovering anything
 * interactive, a select on pressing it. Browsers keep audio silent until the
 * first gesture, so the sounds wait for the first press — hovering before that
 * stays quiet rather than failing. The nav's toggle (`data-sound-toggle`)
 * mutes them, and the choice is remembered (soundStore).
 */
export function UiSounds() {
  useEffect(() => {
    const ctx = new AudioContext();
    const gain = ctx.createGain();
    gain.gain.value = VOLUME;
    gain.connect(ctx.destination);
    let unlocked = false;

    const buffers = new Map<string, AudioBuffer>();
    for (const name of [...TAPS, "select"]) {
      fetch(`/sounds/${name}.wav`)
        .then((res) => res.arrayBuffer())
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => buffers.set(name, buffer))
        .catch(() => {});
    }

    const play = (name: string) => {
      const buffer = buffers.get(name);
      if (!unlocked || isMuted() || !buffer || document.hidden) return;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(gain);
      source.start();
    };

    const onClick = (e: MouseEvent) => {
      const el = interactive(e.target);
      if (!e.isTrusted || !el) return;
      // The press is the gesture that lets the context sound.
      unlocked = true;
      if (el.matches("[data-sound-toggle]")) setMuted(!isMuted());
      play("select");
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const el = interactive(e.target);
      // Moving between an element's own children is not a new hover.
      if (!el || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) return;
      play(TAPS[Math.floor(Math.random() * TAPS.length)]);
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onOver, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onOver, true);
      ctx.close();
    };
  }, []);

  return null;
}
