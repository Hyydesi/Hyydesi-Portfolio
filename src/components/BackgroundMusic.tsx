"use client";

import { useEffect } from "react";
import { isMuted, onMuted } from "./soundStore";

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
 * nav's audio-lines toggle starts and stops it. Browsers hold audio until the
 * reader's first press, so it begins on that, unless they muted on an earlier
 * visit; it rests while the tab is out of sight.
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

    /** Built on the first press, which is what lets it sound. */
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
      audio.play().catch(() => {});
      fadeTo(LEVEL, FADE_IN_S);
    };

    const stop = () => {
      if (!ctx) return;
      fadeTo(0, FADE_OUT_S);
      window.clearTimeout(pauseTimer);
      pauseTimer = window.setTimeout(() => audio.pause(), FADE_OUT_S * 1000);
    };

    const sync = () => {
      if (isMuted() || document.hidden) stop();
      else start();
    };

    const onFirstPress = (e: Event) => {
      if (!e.isTrusted) return;
      document.removeEventListener("pointerdown", onFirstPress, true);
      document.removeEventListener("keydown", onFirstPress, true);
      wire();
      if (!isMuted()) start();
    };

    document.addEventListener("pointerdown", onFirstPress, true);
    document.addEventListener("keydown", onFirstPress, true);
    document.addEventListener("visibilitychange", sync);
    const offMuted = onMuted(sync);

    return () => {
      document.removeEventListener("pointerdown", onFirstPress, true);
      document.removeEventListener("keydown", onFirstPress, true);
      document.removeEventListener("visibilitychange", sync);
      offMuted();
      window.clearTimeout(pauseTimer);
      audio.pause();
      ctx?.close();
    };
  }, []);

  return null;
}
