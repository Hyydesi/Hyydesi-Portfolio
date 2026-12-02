"use client";

import { useEffect } from "react";
import { isMuted, isWaiting, setMuted } from "./soundStore";

/** Five taps, one picked at random per hover so a run along a list doesn't drone. */
const TAPS = ["tap_01", "tap_02", "tap_03", "tap_04", "tap_05"];
const VOLUME = 0.1;
/** The menu's own set (scripts/menu-sounds.py), after kprverse.com's menu, as AAC: a tenth of the WAVs' weight. */
const MENU = ["menu_hover", "menu_open", "menu_close", "menu_select"];
const fileOf = (name: string) => `/sounds/${name}.${MENU.includes(name) ? "m4a" : "wav"}`;

/** The running UiSounds' player, for sounds that answer a state rather than a press. */
let player: ((name: string) => void) | null = null;

/**
 * Play one of the sounds from outside a pointer event — the menu sounding as
 * it opens or closes, however that happened. Silent until UiSounds is up and
 * the first press has unlocked it, and while muted.
 */
export function playUiSound(name: string) {
  player?.(name);
}

/** The elements a hover is counted against, so moving inside one isn't a new hover. */
const CONTROL = "button, a[href], select, summary, [role='button'], [role='link'], [data-sound]";

/**
 * What a pointer is over, if it can be clicked — which is to say, if the
 * cursor has turned to the hand there: the sounds follow what the page shows
 * as pressable, not which tag it happens to be. A clickable thing that draws
 * its own cursor instead (cursor-none) opts in with `data-sound`.
 */
function clickable(target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  if (target.closest("[inert], [aria-disabled='true'], :disabled")) return null;
  const opted = target.closest("[data-sound]");
  if (opted) return opted;
  if (getComputedStyle(target).cursor !== "pointer") return null;
  return target.closest(CONTROL) ?? target;
}

/**
 * UI sounds from SND (snd.dev, kit 01): a tap on hovering anything that can
 * be clicked, a select on pressing it. Browsers keep audio silent until the
 * first gesture, so the sounds wait for the first press — hovering before that
 * stays quiet rather than failing. The nav's toggle (`data-sound-toggle`)
 * mutes them, and the choice is remembered (soundStore).
 *
 * A control can ask for its own hover sound with `data-sound-hover="<name>"`,
 * and `data-sound-quiet` drops the select from a press whose sound comes from
 * what it sets off instead (playUiSound).
 */
export function UiSounds() {
  useEffect(() => {
    const ctx = new AudioContext();
    const gain = ctx.createGain();
    gain.gain.value = VOLUME;
    gain.connect(ctx.destination);
    let unlocked = false;

    const buffers = new Map<string, AudioBuffer>();
    for (const name of [...TAPS, "select", ...MENU]) {
      fetch(fileOf(name))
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
    player = play;

    // Whether the sound was still waiting on the browser when this press
    // began. The press itself is what lets it start (BackgroundMusic), so by
    // the click it may already have; read at the press, not at the click.
    let waitedAtPress = false;
    const onPress = (e: Event) => {
      if (e.isTrusted) waitedAtPress = isWaiting();
    };

    const onClick = (e: MouseEvent) => {
      const el = clickable(e.target);
      if (!e.isTrusted || !el) return;
      // The press is the gesture that lets the context sound.
      unlocked = true;
      // The toggle showed the sound off while it waited, so a press on it
      // then turns it on — which the press has just done — rather than off.
      if (el.matches("[data-sound-toggle]") && !(waitedAtPress && !isMuted())) setMuted(!isMuted());
      // A control can ask for its own press sound with `data-sound-click`.
      if (!el.closest("[data-sound-quiet]")) play(el.closest("[data-sound-click]")?.getAttribute("data-sound-click") || "select");
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const el = clickable(e.target);
      // Moving between an element's own children is not a new hover.
      if (!el || (e.relatedTarget instanceof Node && el.contains(e.relatedTarget))) return;
      const own = el.closest("[data-sound-hover]")?.getAttribute("data-sound-hover");
      play(own || TAPS[Math.floor(Math.random() * TAPS.length)]);
    };

    document.addEventListener("pointerdown", onPress, true);
    document.addEventListener("keydown", onPress, true);
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onOver, true);
    return () => {
      document.removeEventListener("pointerdown", onPress, true);
      document.removeEventListener("keydown", onPress, true);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onOver, true);
      if (player === play) player = null;
      ctx.close();
    };
  }, []);

  return null;
}
