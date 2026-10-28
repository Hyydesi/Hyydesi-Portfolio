"""
The menu's sounds, synthesised here rather than taken from anywhere, in the
manner of kprverse.com's menu: a dry digital flicker for hovering a
destination, a filtered whoosh that swells as the panel opens, and a shorter
one that falls away as it closes.

    python3 scripts/menu-sounds.py

writes public/sounds/menu_hover.wav, menu_open.wav and menu_close.wav — mono,
16-bit, 44.1kHz, like the SND kit beside them. Seeded, so a rerun gives the
same files. The site plays them as AAC, a tenth the weight; convert each with

    afconvert -f m4af -d aac -b 96000 menu_open.wav menu_open.m4a

and keep only the .m4a in public/sounds.
"""

import wave
from pathlib import Path

import numpy as np

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "public" / "sounds"
rng = np.random.default_rng(7)


def seconds(n: float) -> np.ndarray:
    return np.arange(int(n * RATE)) / RATE


def lowpass(signal: np.ndarray, cutoff: np.ndarray) -> np.ndarray:
    """A one-pole low-pass whose cutoff (Hz) can move sample by sample."""
    a = 1 - np.exp(-2 * np.pi * cutoff / RATE)
    out = np.empty_like(signal)
    y = 0.0
    for i, (x, k) in enumerate(zip(signal, a)):
        y += k * (x - y)
        out[i] = y
    return out


def sweep(t: np.ndarray, start: float, end: float) -> np.ndarray:
    """A sine gliding exponentially from `start` to `end` Hz across `t`."""
    f = start * (end / start) ** (t / t[-1])
    return np.sin(2 * np.pi * np.cumsum(f) / RATE)


def hover() -> np.ndarray:
    """Seven ticks of 2–4kHz, closer together and quieter as they go — the
    sound of the letters settling under the scramble."""
    out = np.zeros(int(0.34 * RATE))
    at = 0.0
    for n in range(7):
        t = seconds(0.012)
        pitch = rng.uniform(2000, 4200)
        tick = np.sin(2 * np.pi * pitch * t) * np.exp(-t * 520)
        start = int(at * RATE)
        out[start : start + len(tick)] += tick * 0.85**n
        at += 0.05 * 0.88**n
    t = seconds(len(out) / RATE)
    # A faint high hiss under the ticks, gone well before the end.
    out += lowpass(rng.standard_normal(len(t)), np.full(len(t), 6000.0)) * 0.08 * np.exp(-t * 14)
    return out


def whoosh(length: float, rising: bool) -> np.ndarray:
    t = seconds(length)
    p = t / length
    if rising:
        # Swells to a peak a little past halfway, as the panel opens down.
        env = np.sin(np.pi * np.clip(p / 0.62, 0, 1) / 2) ** 2 * np.exp(-np.clip(p - 0.62, 0, None) * 9)
        cutoff = 400 + 3200 * np.sin(np.pi * np.clip(p / 0.62, 0, 1) / 2)
        tone = sweep(t, 260, 780)
    else:
        # Comes in at once and falls away, as the panel folds up.
        env = np.clip(p / 0.12, 0, 1) * np.exp(-p * 4.2)
        cutoff = 3400 * np.exp(-p * 3) + 300
        tone = sweep(t, 720, 220)
    air = lowpass(rng.standard_normal(len(t)), cutoff)
    air /= np.abs(air).max()
    return (air * 0.75 + tone * 0.25) * env


def write(name: str, signal: np.ndarray, peak: float) -> None:
    fade = min(len(signal), int(0.004 * RATE))
    signal = signal.copy()
    signal[-fade:] *= np.linspace(1, 0, fade)
    signal *= peak / np.abs(signal).max()
    data = (signal * 32767).astype("<i2").tobytes()
    with wave.open(str(OUT / f"{name}.wav"), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(data)


write("menu_hover", hover(), 0.7)
write("menu_open", whoosh(1.1, rising=True), 0.9)
write("menu_close", whoosh(0.8, rising=False), 0.9)
