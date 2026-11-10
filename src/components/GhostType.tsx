"use client";

import { useEffect, useState } from "react";

/**
 * A sentence that writes itself the way an editor with AI completions does,
 * after React Bits Pro's Ghost Type: the opening is typed in behind a caret,
 * a beat later the rest is offered as ghost text — streamed in a word at a
 * time, faint, with a Tab key after it — and then accepted: the key goes
 * down, the accent sweeps through the new words and they settle into the
 * text's own colour. It plays once and stays written out.
 *
 * Every character holds its place from the first paint and is only shown, so
 * nothing around it reflows while it writes; the caret and the key are laid
 * over the text rather than in it. Assistive tech gets the sentence whole.
 *
 * `startAt` is when to begin, in ms from when it is given — `null` holds it
 * hidden, and taken back to `null` wipes it, so it can be played again.
 * `highlight` keeps a run of it in a colour of its own once it is in. `pace`
 * scales every beat of it, so the same play can be run quicker. Someone
 * who has asked for less movement gets the sentence straight away.
 */

/** Ms per typed character, give or take a little, as a hand types. */
const TYPE_MS = 45;
/** Ms between streamed ghost words. */
const STREAM_MS = 70;
/** How long it "thinks" before the suggestion comes, and waits before taking it. */
const THINK_MS = 600;
const ACCEPT_MS = 1200;
/** How long the caret stays once the sentence is in. */
const HOLD_MS = 1800;
/** How far apart each accepted character's sweep starts. */
const SWEEP_STEP_MS = 6;
/** How long one character's sweep runs (.ghost-swept in globals.css). */
const SWEEP_MS = 700;

type Phase = "idle" | "typing" | "thinking" | "streaming" | "offered" | "accepted" | "done";

export function GhostType({
  text,
  completion,
  startAt,
  highlight,
  pace = 1,
}: {
  /** The part that is typed. */
  text: string;
  /** The ending offered and accepted; start it with a space if it follows a word. */
  completion: string;
  startAt: number | null;
  /** Characters `start` to `end` of the whole, set in `className`. */
  highlight?: { start: number; end: number; className: string };
  /** Each beat's length against the natural hand's: 0.5 plays it twice as fast. */
  pace?: number;
}) {
  const full = text + completion;
  const words = wordEnds(completion);
  const [phase, setPhase] = useState<Phase>("idle");
  const [typed, setTyped] = useState(0);
  const [streamed, setStreamed] = useState(0);

  useEffect(() => {
    if (startAt === null) {
      setPhase("idle");
      setTyped(0);
      setStreamed(0);
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(text.length);
      setStreamed(words.length);
      setPhase("done");
      return;
    }
    const timers: number[] = [];
    const after = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));

    let t = startAt;
    after(t, () => setPhase("typing"));
    for (let i = 1; i <= text.length; i++) {
      t += keyMs(text, i) * pace;
      after(t, () => setTyped(i));
    }
    after(t, () => setPhase("thinking"));
    t += THINK_MS * pace;
    after(t, () => setPhase("streaming"));
    for (let w = 1; w <= words.length; w++) {
      t += STREAM_MS * pace;
      after(t, () => setStreamed(w));
    }
    after(t, () => setPhase("offered"));
    t += ACCEPT_MS * pace;
    after(t, () => setPhase("accepted"));
    t += (completion.length * SWEEP_STEP_MS + SWEEP_MS) * pace + HOLD_MS;
    after(t, () => setPhase("done"));
    return () => timers.forEach((id) => window.clearTimeout(id));
    // The sentence is fixed for the component's life; only the start moves it.
  }, [startAt]);

  // How many of the completion's characters are out, as ghost or for good.
  const shownGhost = streamed ? words[streamed - 1] : 0;
  const caretAt = phase === "accepted" || phase === "done" ? full.length : typed;
  const accepted = phase === "accepted" || phase === "done";

  return (
    <>
      <span className="sr-only">{full}</span>
      <span aria-hidden>
        {[...full].map((ch, i) => {
          const ghostIndex = i - text.length;
          const isGhost = ghostIndex >= 0;
          const shown = isGhost ? ghostIndex < shownGhost : i < typed;
          const lit = highlight && i >= highlight.start && i < highlight.end ? highlight.className : "";
          return (
            <span
              key={i}
              className={`relative ${isGhost && accepted ? "ghost-swept" : ""} ${lit}`}
              style={{
                visibility: shown ? undefined : "hidden",
                opacity: isGhost && !accepted ? 0.38 : undefined,
                animationDelay: isGhost && accepted ? `${ghostIndex * SWEEP_STEP_MS * pace}ms` : undefined,
                animationDuration: isGhost && accepted && pace !== 1 ? `${SWEEP_MS * pace}ms` : undefined,
              }}
            >
              {ch}
              {/* The caret sits just after the last character in, over the
                  text so it takes no room. */}
              {phase !== "idle" && phase !== "done" && i === caretAt - 1 ? (
                <span
                  className={`ghost-caret ${phase === "thinking" || phase === "offered" || phase === "accepted" ? "ghost-caret-blink" : ""}`}
                />
              ) : null}
              {(phase === "offered" || phase === "accepted") && isGhost && ghostIndex === completion.length - 1 ? (
                <kbd className={`ghost-hint ${phase === "accepted" ? "ghost-hint-pressed" : ""}`}>Tab</kbd>
              ) : null}
            </span>
          );
        })}
      </span>
    </>
  );
}

/** Where each word of the completion ends, so it can be streamed a word at a time. */
function wordEnds(s: string) {
  const ends: number[] = [];
  const re = /\s*\S+/g;
  for (let m = re.exec(s); m; m = re.exec(s)) ends.push(m.index + m[0].length);
  return ends;
}

/** How long after the one before the `i`th character of `text` goes down. */
function keyMs(text: string, i: number) {
  // A natural hand: a little quicker or slower each key, a pause after a stop.
  return TYPE_MS * (0.6 + 0.8 * jitter(i)) + (/[.,]/.test(text[i - 2] ?? "") ? 120 : 0);
}

/**
 * How long from `startAt` until the sentence is written for good: typed,
 * offered and accepted, the sweep through it run, at a `pace` of 1. What
 * follows it on the page can be held back this long, to come in once it has
 * been read.
 */
export function ghostTypeMs(text: string, completion: string) {
  let t = 0;
  for (let i = 1; i <= text.length; i++) t += keyMs(text, i);
  t += THINK_MS + wordEnds(completion).length * STREAM_MS + ACCEPT_MS;
  return t + completion.length * SWEEP_STEP_MS + SWEEP_MS;
}

/** A steady wobble in [0, 1) from a character's place, the same on every visit. */
function jitter(i: number) {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
