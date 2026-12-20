"""Synthesises the walkthrough soundtrack: a light original tune, village-green birdsong,
a bat-on-ball knock on each tap and applause where the timeline asks for it.

Everything is generated here from sine waves and noise, so there are no licensed samples.

Usage: uv run --with numpy python soundtrack.py <timeline.json> <out.wav>
"""

import json
import sys
import wave

import numpy as np

SR = 44100
rng = np.random.default_rng(7)


def bandpass(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(len(x), 1 / SR)
    spec[(freqs < lo) | (freqs > hi)] = 0
    return np.fft.irfft(spec, len(x))


def add(mix: np.ndarray, sound: np.ndarray, at: float, gain: float = 1.0, pan: float = 0.0) -> None:
    i = int(at * SR)
    if i >= len(mix):
        return
    sound = sound[: len(mix) - i]
    mix[i : i + len(sound), 0] += sound * gain * (1 - max(0.0, pan))
    mix[i : i + len(sound), 1] += sound * gain * (1 + min(0.0, pan))


def pluck(freq: float, dur: float, bright: float = 1.0) -> np.ndarray:
    """A soft marimba-like note: a few harmonics with fast decay."""
    t = np.arange(int(dur * SR)) / SR
    out = np.zeros_like(t)
    for n, amp in ((1, 1.0), (2, 0.35 * bright), (4, 0.18 * bright), (6, 0.05 * bright)):
        out += amp * np.sin(2 * np.pi * freq * n * t) * np.exp(-t * (3.5 + 2.2 * n))
    attack = np.minimum(1, t / 0.004)
    return out * attack


def knock() -> np.ndarray:
    """Bat on ball: a woody thock."""
    t = np.arange(int(0.25 * SR)) / SR
    body = np.sin(2 * np.pi * 620 * t) * np.exp(-t * 55) + 0.6 * np.sin(2 * np.pi * 1450 * t) * np.exp(-t * 90)
    click = bandpass(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 220)
    thump = np.sin(2 * np.pi * 150 * t) * np.exp(-t * 40)
    return 0.8 * body + 0.5 * click + 0.5 * thump


def applause(dur: float) -> np.ndarray:
    n = int(dur * SR)
    out = np.zeros(n)
    t = np.arange(int(0.03 * SR)) / SR
    env = np.exp(-t * 160)
    for _ in range(int(dur * 85)):
        # most claps early, thinning out
        at = int(min(n - len(t) - 1, abs(rng.normal(0.25, 0.42)) * n * 0.9))
        clap = rng.standard_normal(len(t)) * env * rng.uniform(0.3, 1.0)
        out[at : at + len(t)] += clap
    out = bandpass(out, 900, 5200)
    fade = np.minimum(1, np.arange(n) / (0.15 * SR)) * np.minimum(1, (n - np.arange(n)) / (1.2 * SR))
    return out * fade / (np.max(np.abs(out)) + 1e-9)


def chirp() -> np.ndarray:
    """One bird phrase: a few quick swept whistles."""
    parts = []
    base = rng.uniform(2600, 4200)
    for _ in range(int(rng.integers(2, 6))):
        d = rng.uniform(0.05, 0.11)
        t = np.arange(int(d * SR)) / SR
        f0, f1 = base * rng.uniform(0.9, 1.15), base * rng.uniform(1.05, 1.45)
        phase = 2 * np.pi * (f0 * t + (f1 - f0) * t**2 / (2 * d))
        parts.append(np.sin(phase) * np.sin(np.pi * t / d) ** 2)
        parts.append(np.zeros(int(rng.uniform(0.03, 0.09) * SR)))
    return np.concatenate(parts)


def note(name: str) -> float:
    semis = {"C": -9, "D": -7, "E": -5, "F#": -3, "G": -2, "A": 0, "B": 2}
    return 440.0 * 2 ** ((semis[name[:-1]] + 12 * (int(name[-1]) - 4)) / 12)


def music(total: float) -> np.ndarray:
    """An original four-bar loop in G major: bass, broken chords and a small tune on top."""
    bpm = 100
    beat = 60 / bpm
    mix = np.zeros((int(total * SR), 2))
    chords = [
        ("G2", ["G3", "B3", "D4", "B3"]),
        ("E2", ["E3", "G3", "B3", "G3"]),
        ("C3", ["E3", "G3", "C4", "G3"]),
        ("D3", ["F#3", "A3", "D4", "A3"]),
    ]
    tune = [  # (beat offset within the 16-beat loop, note, length in beats)
        (0, "D5", 1), (1, "B4", 0.5), (1.5, "D5", 0.5), (2, "G5", 1.5),
        (4, "E5", 1), (5, "D5", 0.5), (5.5, "B4", 0.5), (6, "E5", 1.5),
        (8, "G5", 1), (9, "E5", 0.5), (9.5, "C5", 0.5), (10, "E5", 1), (11, "G5", 1),
        (12, "A5", 1), (13, "F#5", 0.5), (13.5, "D5", 0.5), (14, "A4", 0.5), (14.5, "B4", 0.5), (15, "D5", 1),
    ]
    loop = 16 * beat
    start, k = 0.6, 0
    while start + loop * k < total - 2:
        t0 = start + loop * k
        for bar, (bass, arp) in enumerate(chords):
            b0 = t0 + bar * 4 * beat
            add(mix, pluck(note(bass), 1.6, 0.4), b0, 0.5)
            add(mix, pluck(note(bass), 1.0, 0.4), b0 + 2.5 * beat, 0.3)
            for step in range(8):
                add(mix, pluck(note(arp[step % 4]), 0.8), b0 + step * beat / 2, 0.2, pan=-0.3)
        if k % 2 == 1 or k == 0:
            for off, n, length in tune:
                add(mix, pluck(note(n), 0.5 + length * 0.5, 1.4), t0 + off * beat, 0.3, pan=0.25)
        k += 1
    return mix


def main() -> None:
    timeline = json.load(open(sys.argv[1]))
    total = timeline["total"]
    mix = music(total) * 0.55

    # birdsong in the gaps
    t = 0.3
    while t < total - 1:
        add(mix, chirp(), t, rng.uniform(0.02, 0.05), pan=rng.uniform(-0.8, 0.8))
        t += rng.uniform(0.9, 2.6)

    hit = knock()
    for scene in timeline["scenes"]:
        if scene["tap"]:
            add(mix, hit, scene["start"] + scene["d"] - 1.15, 0.32)
        if scene["sfx"] == "applause":
            add(mix, applause(3.6), scene["start"] + 0.25, 0.2)

    n = len(mix)
    ramp = np.arange(n) / SR
    mix *= (np.minimum(1, ramp / 1.0) * np.minimum(1, (total - ramp) / 2.5))[:, None]
    mix *= 0.85 / np.max(np.abs(mix))
    with wave.open(sys.argv[2], "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())
    print(f"wrote {sys.argv[2]}: {total:.1f}s")


if __name__ == "__main__":
    main()
