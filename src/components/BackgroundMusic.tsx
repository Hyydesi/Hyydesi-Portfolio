"use client";

import { useEffect } from "react";
import { isMuted, onMuted, setWaiting } from "./soundStore";

/**
 * "Softhearted" by Tranquilium (Uppbeat), whole, re-encoded to 96kbps AAC. It
 * opens on a 4s fade and closes on a 7s one, so looping it breathes out and in
 * rather than cutting.
 */
const SRC = "/sounds/ambient-softhearted.m4a";
/**
 * Where it sits: about 14dB down, a little under the UI taps, so it is felt
 * more than listened to. The track runs near -22dB RMS, so this lands it
 * around -36.
 */
const LEVEL = 0.2;
const FADE_IN_S = 3;
const FADE_OUT_S = 0.6;

/**
 * The background music, on the same switch as the UI sounds (soundStore): the
 * nav's audio-lines toggle starts and stops it. It tries to start as the page
 * opens, which a browser allows on a site the reader often plays sound on;
 * otherwise it holds until the reader's first press — a click, a tap or a key,
 * not a scroll — and begins on that. It rests while the tab is out of sight.
 *
 * The level is a Web Audio gain rather than the element's volume, which iOS
 * ignores — there, the element alone would play at full.
 */
export function BackgroundMusic() {
  useEffect(() => {
    const audio = new Audio();
    audio.loop = true;
    audio.preload = "none";
    let ctx: AudioContext | null = null;
    let gain: GainNode | null = null;
    let pauseTimer = 0;

    /**
     * The events a browser counts as the reader pressing, which let a page
     * sound: on a touch screen that is the end of the tap, not its start.
     */
    const PRESSES = ["pointerdown", "pointerup", "touchend", "keydown"] as const;
    const listen = (on: boolean) =>
      PRESSES.forEach((type) =>
        on
          ? document.addEventListener(type, onPress, true)
          : document.removeEventListener(type, onPress, true),
      );

    const wire = () => {
      if (ctx) return;
      ctx = new AudioContext();
      gain = ctx.createGain();
      gain.gain.value = 0;
      ctx.createMediaElementSource(audio).connect(gain).connect(ctx.destination);
      audio.src = SRC;
    };

    const fadeTo = (level: number, seconds: number) => {
      if (!ctx || !gain) return;
      const now = ctx.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(level, now + seconds);
    };

    const start = () => {
      if (!ctx) return;
      window.clearTimeout(pauseTimer);
      ctx.resume().catch(() => {});
      audio
        .play()
        .then(() => {
          // Sounding at last: no need to wait on presses any more.
          if (ctx?.state === "running") listen(false);
        })
        .catch(() => {});
      fadeTo(LEVEL, FADE_IN_S);
    };

    const stop = () => {
      if (!ctx) return;
      fadeTo(0, FADE_OUT_S);
      window.clearTimeout(pauseTimer);
      pauseTimer = window.setTimeout(() => audio.pause(), FADE_OUT_S * 1000);
    };

    // Heard at last: the browser has let it through and it is under way.
    const heard = () => {
      if (ctx?.state === "running" && !audio.paused) setWaiting(false);
    };

    const sync = () => {
      if (isMuted() || document.hidden) stop();
      else start();
    };

    // Every press tries again until the music is playing: the first one may
    // not have been enough (a tap's start, a press the browser didn't count).
    function onPress(e: Event) {
      if (!e.isTrusted || isMuted() || document.hidden) return;
      start();
    }

    wire();
    audio.addEventListener("playing", heard);
    // Set by wire(), which TypeScript can't see through.
    (ctx as AudioContext | null)?.addEventListener("statechange", heard);
    listen(true);
    if (!isMuted()) start();
    document.addEventListener("visibilitychange", sync);
    const offMuted = onMuted(sync);

    return () => {
      audio.removeEventListener("playing", heard);
      listen(false);
      document.removeEventListener("visibilitychange", sync);
      offMuted();
      window.clearTimeout(pauseTimer);
      audio.pause();
      ctx?.close();
    };
  }, []);

  return null;
}
