"""
The menu's sounds, synthesised here rather than taken from anywhere, in the
manner of a game's HUD: the menu powering up as it opens (a sub thump, a
rising sweep with a shimmer of FM over it, a bright two-note lock-on at the
top), powering down as it closes, a short digital blip for pointing at a
plate or a destination, and for choosing one a click and a crackle after
kprverse.com's nav.

    python3 scripts/menu-sounds.py

writes public/sounds/menu_open.wav, menu_close.wav, menu_hover.wav and
menu_select.wav — mono (the last in stereo), 16-bit, 44.1kHz, like the SND kit beside them.
Seeded, so a rerun gives the same files. The site plays them as AAC, a tenth
the weight; convert each with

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


def glide(t: np.ndarray, start: float, end: float, curve: float = 1.0) -> np.ndarray:
    """The phase of a tone gliding exponentially from `start` to `end` Hz across `t`."""
    p = (t / t[-1]) ** curve
    f = start * (end / start) ** p
    return 2 * np.pi * np.cumsum(f) / RATE


def crush(signal: np.ndarray, bits: int, hold: int) -> np.ndarray:
    """Fewer levels and a lower rate: the grit of an old console's DAC."""
    held = np.repeat(signal[::hold], hold)[: len(signal)]
    steps = 2 ** (bits - 1)
    return np.round(held * steps) / steps


def echo(signal: np.ndarray, delay: float, feedback: float, taps: int) -> np.ndarray:
    out = np.concatenate([signal, np.zeros(int(delay * RATE * taps))])
    for n in range(1, taps + 1):
        at = int(delay * RATE * n)
        out[at : at + len(signal)] += signal * feedback**n
    return out


def pad(signal: np.ndarray, length: int) -> np.ndarray:
    return np.concatenate([signal, np.zeros(max(0, length - len(signal)))])[:length]


def power_up() -> np.ndarray:
    """The menu opening, 0.75s: a sub thump as the page dims, a sweep rising
    under the plates as they deploy, and a two-note lock-on as the hub lights."""
    length = int(0.95 * RATE)
    out = np.zeros(length)

    # The thump: a sine dropping from 140 to 45Hz, gone in a tenth of a second.
    t = seconds(0.16)
    out[: len(t)] += np.sin(glide(t, 140, 45)) * np.exp(-t * 28) * 0.9

    # The sweep: a saw-ish rise from 160Hz to 1.3kHz, its brightness opening up
    # with it, and a fifth above it shimmering on FM.
    t = seconds(0.5)
    phase = glide(t, 160, 1300, 1.6)
    saw = sum(np.sin(k * phase) / k for k in range(1, 7))
    env = np.clip(t / 0.05, 0, 1) * (0.55 + 0.45 * (t / t[-1]))
    body = lowpass(saw, 600 + 5200 * (t / t[-1]) ** 1.4) * env
    shimmer = np.sin(1.5 * phase + 2.2 * np.sin(phase * 3.01)) * env * 0.22
    rise = crush(body * 0.6 + shimmer, 10, 2)
    at = int(0.03 * RATE)
    out[at : at + len(rise)] += rise

    # The lock-on: two short bright notes a fourth apart, square-ish, with a
    # quick tail.
    for k, (pitch, start) in enumerate([(1568.0, 0.5), (2093.0, 0.585)]):
        t = seconds(0.16)
        tone = np.tanh(3 * np.sin(2 * np.pi * pitch * t)) * np.exp(-t * (30 if k == 0 else 18))
        tone += np.sin(2 * np.pi * pitch * 2 * t) * np.exp(-t * 60) * 0.3
        at = int(start * RATE)
        out[at : at + len(t)] += tone * 0.32

    # A breath of filtered air under the whole of it.
    t = seconds(length / RATE)
    p = t / t[-1]
    air = lowpass(rng.standard_normal(length), 900 + 5000 * np.sin(np.pi * np.clip(p / 0.6, 0, 1) / 2))
    air /= np.abs(air).max()
    out += air * 0.1 * np.sin(np.pi * np.clip(p / 0.6, 0, 1)) ** 2
    return out


def power_down() -> np.ndarray:
    """The menu closing, 0.45s: the sweep falling back down and a soft click
    as it shuts off."""
    length = int(0.5 * RATE)
    out = np.zeros(length)
    t = seconds(0.34)
    phase = glide(t, 1100, 120, 0.7)
    saw = sum(np.sin(k * phase) / k for k in range(1, 6))
    env = np.clip(t / 0.012, 0, 1) * np.exp(-t * 7)
    fall = crush(lowpass(saw, 4200 * np.exp(-t * 7) + 250) * env, 10, 2)
    out[: len(fall)] += fall * 0.7

    # The shut-off: a tick and a little sub, as a screen goes dark.
    t = seconds(0.06)
    click = np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 400) * 0.35
    click += np.sin(glide(t, 90, 50)) * np.exp(-t * 60) * 0.4
    at = int(0.3 * RATE)
    out[at : at + len(t)] += click
    return out


def blip() -> np.ndarray:
    """Pointing at a plate, 0.15s: a quick upward chirp, square and crushed, with
    a ghost of it after — a HUD's cursor moving onto a slot."""
    t = seconds(0.045)
    phase = glide(t, 1450, 2350, 0.6)
    chirp = np.sign(np.sin(phase)) * 0.55 + np.sin(phase) * 0.45
    chirp *= np.clip(t / 0.002, 0, 1) * np.exp(-t * 55)
    chirp = crush(lowpass(chirp, np.full(len(t), 7000.0)), 8, 3)
    return pad(echo(chirp, 0.055, 0.35, 2), int(0.16 * RATE))


def bandpass(signal: np.ndarray, low: float, high: float) -> np.ndarray:
    return lowpass(signal, np.full(len(signal), high)) - lowpass(signal, np.full(len(signal), low))


def flicker() -> np.ndarray:
    """Choosing one, 0.3s, in stereo — after the hover on kprverse.com's nav:
    one sharp click in the 2–3kHz band, then a fifth of a second of faint
    digital crackle, sparse ticks scattered apart in each ear and dying away."""
    length = int(0.3 * RATE)
    out = np.zeros((length, 2))

    # The click: a few milliseconds of band-limited noise and a ping under it,
    # the same in both ears.
    t = seconds(0.012)
    click = bandpass(rng.standard_normal(len(t)), 1800, 3200) * np.exp(-t * 600)
    click = click / np.abs(click).max() + np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 450) * 0.6
    at = int(0.004 * RATE)
    out[at : at + len(t)] += click[:, None]

    # The crackle: ticks at random in each ear, fewer and quieter as it goes.
    for ear in range(2):
        when = 0.012
        while when < 0.24:
            when += rng.exponential(0.011)
            tick_t = seconds(rng.uniform(0.0008, 0.0025))
            tick = bandpass(rng.standard_normal(len(tick_t)), 1500, 4200)
            tick = tick / (np.abs(tick).max() + 1e-9) * np.hanning(len(tick_t))
            level = rng.uniform(0.06, 0.35) * np.exp(-when * 6)
            at = int(when * RATE)
            seg = out[at : at + len(tick), ear]
            seg += tick[: len(seg)] * level
    return out


def write(name: str, signal: np.ndarray, peak: float) -> None:
    fade = min(len(signal), int(0.004 * RATE))
    signal = signal.copy()
    ramp = np.linspace(1, 0, fade)
    signal[-fade:] *= ramp if signal.ndim == 1 else ramp[:, None]
    signal *= peak / np.abs(signal).max()
    data = (signal * 32767).astype("<i2").tobytes()
    with wave.open(str(OUT / f"{name}.wav"), "wb") as f:
        f.setnchannels(1 if signal.ndim == 1 else 2)
        f.setsampwidth(2)
        f.setframerate(RATE)
        f.writeframes(data)


write("menu_open", power_up(), 0.85)
write("menu_close", power_down(), 0.8)
write("menu_hover", blip(), 0.55)
write("menu_select", flicker(), 0.6)
