#!/usr/bin/env python3
"""Compose Lost Byte's ten loopable chapter pieces from notation and acoustic models.

Combine hand-written melodies with modeled instruments and Versilian Studios'
CC0 VSCO 2 Community Edition recordings of flute, harp, marimba and cello.
Use Python with NumPy/SciPy and FFmpeg on PATH. Fetch the pinned WAVs with
fetch-score-samples.py <cache>, then run compose-chapters.py <out> --samples <cache>.
A dash sustains the preceding note; a dot leaves space. Numbers are scale degrees
relative to each piece's tonic. Every row is one measure of equal subdivisions.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import math
import shutil
import subprocess
import warnings
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 44100
TAU = 2 * math.pi
MAJOR = (0, 2, 4, 5, 7, 9, 11)
DORIAN = (0, 2, 3, 5, 7, 9, 10)
MIXOLYDIAN = (0, 2, 4, 5, 7, 9, 10)
LYDIAN = (0, 2, 4, 6, 7, 9, 11)
MINOR = (0, 2, 3, 5, 7, 8, 10)


@dataclass(frozen=True)
class Piece:
    title: str
    tonic: int
    scale: tuple[int, ...]
    pulse: float
    pulses: int
    grid: int
    middle: int
    melody: str
    chords: str
    # Each entry selects a line from the manuscript below.
    form: str
    voice: str
    partner: str


PIECES = {
    "harbor": Piece(
        "Brass Bell Ferry",
        62,
        MAJOR,
        132,
        6,
        6,
        8,
        """
3 - 5 6 - 5 | 2 - - . 3 2 | 1 - 3 5 - 8 | 7 - 5 2 - .
3 5 6 8 - 6 | 4 - - 3 2 . | 5 - 4 2 - 7 | 1 - - . . 2
6 - 8 10 - 9 | 8 - 6 4 5 - | 7 8 9 7 - 5 | 6 - - 5 3 2
3 - 5 8 - 9 | 8 - 6 4 - 3 | 2 4 7 9 - 7 | 8 - - 5 . .
""",
        "1 5 1 5 6 4 5 1 6 4 5 6 1 4 5 1",
        "ABCDEFGHIJKLMNOP",
        "nylon",
        "reed",
    ),
    "memory": Piece(
        "The Refresh Waltz",
        67,
        LYDIAN,
        58,
        3,
        6,
        8,
        """
5 - - 4 3 - | 2 - - . 5 - | 6 - 5 - 3 - | 2 - - - . .
5 - 8 - 7 5 | 4 - - 3 2 - | 3 - 5 - 2 - | 1 - - - . 3
6 - 8 9 10 - | 9 - - - 5 4 | 7 - 6 - 4 - | 5 - - - . .
5 - - 8 7 - | 6 - - 4 3 2 | 2 - 5 - 7 - | 8 - - - . .
""",
        "1 2 6 5 1 2 3 1 6 2 7 5 1 2 5 1",
        "ABCDEFGHIJKLMNOP",
        "glass",
        "cello",
    ),
    "tensor": Piece(
        "Five Shuttles",
        60,
        DORIAN,
        88,
        5,
        10,
        8,
        """
1 . 3 4 - . 5 . 3 - | 2 - . 5 . 6 5 - . . | 3 . 5 6 - . 8 . 5 - | 4 - 2 - . . 1 - . .
1 3 . 4 5 - 6 . 5 - | 7 . 6 - 4 . 2 - . . | 5 - . 3 2 - 4 . 2 - | 1 - - . . . 3 4 5 .
8 - 9 . 10 - . 8 6 - | 7 . 9 7 . 5 4 - . . | 6 - 8 . 9 - . 6 5 - | 4 . 2 - . 4 5 - . .
5 . 3 4 - . 6 . 8 - | 7 - . 5 . 4 2 - . . | 5 6 . 4 3 - 2 . 4 - | 1 - - - . . 5 . . .
""",
        "1 4 6 4 1 7 4 1 6 7 4 2 1 7 4 1",
        "ABCDEFGHIJKLMNOP",
        "marimba",
        "finger",
    ),
    "orchard": Piece(
        "Pocket Escapement",
        65,
        MAJOR,
        82,
        2,
        4,
        16,
        """
3 . 5 6 | 5 - 3 . | 4 6 5 - | 2 - . . 
3 . 5 8 | 7 5 3 . | 2 4 7 - | 1 - . 2 
3 2 3 5 | 6 - 5 . | 4 . 6 8 | 7 - 5 2
6 . 8 10 | 9 - 8 6 | 7 . 5 2 | 3 - - . 
8 . 7 8 | 9 7 6 - | 8 6 4 . | 5 - . 3
4 5 6 8 | 7 - 5 . | 6 . 4 2 | 1 - . .
""",
        "1 1 4 5 1 3 5 1 1 6 4 5 1 3 5 1 6 4 5 1 4 5 4 5 1 6 4 5 4 5 4 1",
        "ABCDEFGHIJKLEFGHMNOPQRSTIJKLUVWX",
        "mandola",
        "oboe",
    ),
    "board": Piece(
        "Copper Footpaths",
        60,
        MIXOLYDIAN,
        78,
        4,
        8,
        8,
        """
. 3 5 - 6 - 5 3 | 4 - . 4 2 - - . | . 1 3 5 7 - 6 5 | 4 - - - . 2 3 .
. 3 5 - 8 - 7 5 | 6 - - 4 2 - . 1 | 2 - 4 - 3 2 - . | 1 - - - . . 3 4
5 - 7 - 8 9 - 7 | 6 - - . 4 3 2 . | 4 - 6 8 7 - 5 4 | 3 - - - - . 2 .
. 3 5 - 7 8 - 5 | 6 - 8 6 4 - 3 1 | 2 - 4 - 5 4 2 . | 1 - - - . 5 . .
""",
        "1 4 1 7 1 4 7 1 5 4 7 1 1 4 7 1",
        "ABCDEFGHIJKLMNOP",
        "tines",
        "finger",
    ),
    "storage": Piece(
        "Turn of the Platter",
        62,
        MINOR,
        142,
        6,
        6,
        8,
        """
8 - 7 5 - 3 | 4 5 6 5 - . | 7 - 5 4 3 - | 2 - - . 3 5
8 - 7 6 - 3 | 4 - - 6 5 4 | 3 - 2 7 - 2 | 1 - - . . .
3 5 8 9 - 8 | 6 - - 8 7 6 | 7 9 11 10 - 9 | 5 - - 4 3 .
6 - 8 10 - 8 | 7 - 5 2 - . | 4 6 5 3 2 - | 1 - - . 3 5
8 - 7 5 - 3 | 6 - 4 2 - . | 3 5 7 5 2 - | 1 - - . . .
""",
        "1 4 7 5 6 4 7 1 1 6 7 3 4 5 4 1 1 4 5 1",
        "ABCDEFGHIJKLMNOPQRST",
        "felt",
        "thumb",
    ),
    "power": Piece(
        "The Lantern Reserve",
        58,
        MAJOR,
        68,
        3,
        6,
        8,
        """
3 - - 2 1 - | 5 - - - 3 - | 6 - 5 - 4 - | 2 - - - . .
3 - 5 - 6 - | 8 - - 7 5 - | 4 - - 2 7 - | 1 - - - . 3
6 - - 8 9 - | 10 - 9 - 8 - | 7 - - 5 3 - | 5 - - - . .
4 - 6 8 9 - | 8 - - 6 4 - | 7 - 5 - 2 - | 3 - - - . .
3 - - 5 8 - | 6 - 5 - 4 - | 2 - 4 - 7 - | 8 - - - - .
""",
        "1 3 4 5 1 6 5 1 6 4 3 5 4 6 5 1 1 4 5 1",
        "ABCDEFGHIJKLMNOPQRST",
        "concertina",
        "cello",
    ),
    "thermal": Piece(
        "Through the Copper Leaves",
        62,
        LYDIAN,
        68,
        4,
        8,
        8,
        """
. . 3 4 5 - - - | 6 - - - . 5 3 - | . 2 4 - 3 - 2 - | 1 - - - - . . .
. . 3 5 8 - 7 - | 6 - - 4 3 - . 2 | 5 - - 4 2 - 7 - | 1 - - - . . 2 3
6 - - 8 9 - - 8 | 7 - 5 - - . 4 - | 6 8 10 - 9 - 6 - | 5 - - - - . . .
. 3 4 5 8 - - 7 | 6 - - 5 4 - 3 - | 2 - 4 - 7 - 9 - | 8 - - - - . . .
""",
        "1 6 2 1 1 2 5 1 6 3 2 5 1 2 5 1",
        "ABCDEFGHIJKLMNOP",
        "flute",
        "harp",
    ),
    "network": Piece(
        "The Seven-Pulse Reply",
        60,
        DORIAN,
        151,
        7,
        7,
        8,
        """
1 3 - . 5 4 - | . . 3 2 - 1 . | 2 4 - . 6 5 - | . 4 2 - . . .
3 5 - 6 8 - . | . 6 4 - 2 4 - | 5 4 2 . 7 2 - | 1 - - . . . .
5 8 - . 9 10 - | . 10 9 8 - 6 . | 6 9 - 8 7 - . | . . 7 5 - 4 2
3 5 - . 8 6 - | . 6 5 4 - 2 . | 5 4 2 . 7 2 - | 1 - - . . 5 .
""",
        "1 1 4 4 1 4 7 1 6 4 2 5 1 4 7 1",
        "ABCDEFGHIJKLMNOP",
        "mutedhorn",
        "thumb",
    ),
    "prism": Piece(
        "A Window Full of Stars",
        63,
        MAJOR,
        148,
        9,
        9,
        8,
        """
3 - 5 8 - - 7 5 - | 6 - - 5 - 4 3 - . | 2 - 4 7 - 9 8 - 7 | 5 - - - - . . . .
3 - 5 8 - 9 10 - 8 | 6 - 8 9 - - 6 4 - | 5 - 3 2 - - 7 9 - | 8 - - - - - . . 5
6 8 10 13 - - 12 10 - | 9 - - 7 - 5 3 - . | 8 - 10 11 - 9 7 - 5 | 6 - - - . 4 3 2 .
3 - 5 8 - - 10 9 - | 8 - 6 4 - - 3 2 - | 2 - 4 7 - 9 7 5 - | 8 - - - - - . . .
""",
        "1 4 5 5 1 6 5 1 6 3 4 4 1 4 5 1",
        "ABCDEFGHIJKLMNOP",
        "vibes",
        "viola",
    ),
}

# Frequencies for struck modes are ratios to the fundamental. A soft mallet/felt
# dampens the upper modes first. String partials contain pick-position nulls.
STRUCK = {
    "glass": ((1, 2.71, 4.18, 6.12), (1, 0.29, 0.13, 0.045), (1.35, 0.58, 0.23, 0.11)),
    "vibes": ((1, 4, 10.1, 14.5), (1, 0.25, 0.075, 0.018), (1.45, 0.36, 0.16, 0.07)),
    "tines": ((1, 2, 3.01, 6.95), (1, 0.34, 0.16, 0.075), (1.5, 0.85, 0.47, 0.25)),
    "thumb": ((1, 2.65, 5.22, 8), (1, 0.29, 0.12, 0.054), (0.8, 0.28, 0.13, 0.09)),
    "bell": ((1, 2.41, 3.77, 5.19), (1, 0.30, 0.095, 0.045), (1.3, 0.67, 0.32, 0.16)),
    "wood": ((1, 1.53, 2.77, 4.21), (1, 0.40, 0.2, 0.085), (0.082, 0.045, 0.034, 0.021)),
}
STRING = {
    "nylon": (0.18, 1.50, 0.22),
    "finger": (0.27, 1.65, 0.34),
    "mandola": (0.13, 0.90, 0.33),
    "felt": (0.20, 1.30, 0.17),
    "bass": (0.24, 1.10, 0.15),
}
WIND = {
    "reed": ([1, 0.06, 0.38, 0.035, 0.14, 0.02, 0.045], 0.038, 0.0023),
    "oboe": ([1, 0.43, 0.38, 0.18, 0.11, 0.075, 0.035], 0.045, 0.0020),
    "concertina": ([1, 0.48, 0.20, 0.13, 0.052, 0.041], 0.067, 0.0010),
    "mutedhorn": ([1, 0.48, 0.25, 0.16, 0.10, 0.055], 0.047, 0.0017),
}
SAMPLED = {
    "flute": ("flute", (60, 72), 0.11),
    "harp": ("harp", (48, 62), 0.36),
    "marimba": ("marimba", (65, 72), 0.28),
    "cello": ("cello", (43, 60), 0.19),
    "pizz": ("pizz", (43, 60), 0.21),
    "viola": ("cello", (43, 60), 0.23),
}


class Band:
    def __init__(self, id, piece, samples):
        self.id, self.piece = id, piece
        self.bar = piece.pulses * 60 / piece.pulse
        self.unit = self.bar / piece.grid
        self.n = round(SR * self.bar * len(piece.form))
        self.mix = np.zeros((self.n, 2), dtype=np.float32)
        self.rng = np.random.default_rng(
            int.from_bytes(hashlib.sha256(id.encode()).digest()[:8], "big")
        )
        self.samples = {}
        for family, roots, _ in SAMPLED.values():
            if family in self.samples:
                continue
            layers = []
            for suffix, root in zip(("low", "high"), roots):
                with warnings.catch_warnings():
                    warnings.filterwarnings(
                        "ignore", message=r"Chunk \(non-data\).*", category=wavfile.WavFileWarning
                    )
                    rate, y = wavfile.read(samples / f"{family}-{suffix}.wav")
                assert rate == SR
                y = y.astype(np.float32)
                if y.ndim == 2:
                    y = 0.54 * y[:, 0] + 0.46 * y[:, 1]
                y /= np.max(np.abs(y))
                # Discard leading setup silence, preserving bow/breath/pluck attacks.
                start = np.flatnonzero(np.abs(y) > 0.012)[0]
                y = y[max(0, start - round(0.003 * SR)) :]
                y = signal.sosfilt(signal.butter(2, [42, 8500], "bandpass", fs=SR, output="sos"), y)
                layers.append((root, y.astype(np.float32)))
            self.samples[family] = layers

    def pitch(self, degree):
        octave, step = divmod(degree - 1, 7)
        return self.piece.tonic + self.piece.scale[step] + 12 * octave

    def add(self, start, mono, amp, pan):
        at = round(start * SR) % self.n
        angle = (pan + 1) * math.pi / 4
        sample = (amp * mono).astype(np.float32)[:, None] * np.array(
            [math.cos(angle), math.sin(angle)], np.float32
        )
        split = min(len(sample), self.n - at)
        self.mix[at : at + split] += sample[:split]
        if split < len(sample):
            self.mix[: len(sample) - split] += sample[split:]

    def hit(self, at, timbre, note, duration, gain, pan=0):
        rng = self.rng
        # Slight changes in strength and pitch keep repeated plucks and bow strokes alive.
        gain *= rng.uniform(0.93, 1.04)
        variation = rng.normal(0, 0.017)
        f = 440 * 2 ** ((note - 69 + variation) / 12)
        if timbre in SAMPLED:
            family, _, release = SAMPLED[timbre]
            gate = max(0.075, duration)
            root, y = min(self.samples[family], key=lambda layer: abs(layer[0] - note))
            speed = 2 ** ((note - root + variation) / 12)
            length = min(round((gate + release) * SR), int((len(y) - 2) / speed))
            x = np.arange(length) * speed
            k = x.astype(int)
            wave = y[k] + (x - k) * (y[k + 1] - y[k])
            t = np.arange(length) / SR
            a = 0.004 if family in ("marimba", "harp", "pizz") else 0.020
            env = (1 - np.exp(-t / a)) * np.exp(-4.2 * np.maximum(t - gate, 0) / release)
            wave *= env
            if family == "flute":
                wave *= 0.76
        elif timbre in STRUCK:
            modes, levels, times = STRUCK[timbre]
            release = 0.42 if timbre != "wood" else 0.095
            t = np.arange(round(SR * (duration + release))) / SR
            wave = np.zeros(len(t))
            for m, lev, life in zip(modes, levels, times):
                if f * m < SR * 0.44:
                    wave += lev * np.sin(TAU * f * m * t) * np.exp(-t / life)
            wave *= (1 - np.exp(-t / (0.006 if timbre != "wood" else 0.003))) * np.exp(
                -4 * np.maximum(t - duration, 0) / release
            )
            if timbre == "vibes":
                wave *= 0.92 + 0.08 * np.cos(TAU * 3.1 * t)
            wave *= 0.79
        elif timbre in STRING:
            pick, life, brightness = STRING[timbre]
            release = 0.32 if timbre != "bass" else 0.18
            t = np.arange(round(SR * (duration + release))) / SR
            wave = np.zeros(len(t))
            for h in range(1, 15):
                freq = f * h * (1 + 0.000075 * h * h)
                if freq > SR * 0.44:
                    break
                strength = (
                    np.sin(math.pi * pick * h) / np.sin(math.pi * pick) / h ** (1.66 - brightness)
                )
                env = np.exp(-t * (1 + 0.31 * h + 0.055 * h * h) / life)
                wave += strength * env * np.sin(TAU * freq * t + 0.07 * h)
                if timbre in ("mandola", "felt") and h <= 5:
                    wave += 0.28 * strength * env * np.sin(TAU * freq * 1.0026 * t + 0.04 * h)
            wave *= (1 - np.exp(-t / (0.009 if timbre == "felt" else 0.0035))) * np.exp(
                -4 * np.maximum(t - duration, 0) / release
            )
            wave *= 0.63
        else:
            harmonics, attack, vibrato = WIND[timbre]
            release = 0.10 if timbre != "concertina" else 0.17
            t = np.arange(round(SR * (duration + release))) / SR
            vibr = (1 - np.exp(-t / 0.28)) * vibrato * np.sin(TAU * 4.6 * t)
            bend = (0.010 if timbre == "mutedhorn" else 0.003) * np.exp(-t / 0.035)
            phase = TAU * f * np.cumsum(1 + vibr - bend) / SR
            wave = np.zeros(len(t))
            for h, level in enumerate(harmonics, 1):
                wave += (
                    level * (1 - np.exp(-t / (0.018 + h * 0.005))) * np.sin(h * phase + 0.12 * h)
                )
                if timbre == "concertina":
                    wave += 0.19 * level * np.sin(1.0032 * h * phase + 0.15)
            breath = signal.sosfilt(
                signal.butter(2, [800, 3600], "bandpass", fs=SR, output="sos"),
                rng.normal(size=len(t)),
            )
            wave = (
                (0.65 * wave + 0.025 * breath)
                * (1 - np.exp(-t / attack))
                * (0.91 + 0.09 * np.sin(TAU * 0.82 * t))
            )
            wave *= np.exp(-4 * np.maximum(t - duration, 0) / release)
        # Every sounding event ends at zero, including when a glock/harp is damped.
        fade = min(len(wave), round(0.008 * SR))
        wave[-fade:] *= np.linspace(1, 0, fade)
        self.add(at, wave, gain, pan)

    def note(self, b, at, timbre, midi, span, gain, pan=0, volume=1):
        # Exact phrase/downbeat positions stay fixed; other strokes vary by a few ms.
        offset = 0 if at == 0 else self.rng.uniform(-0.006, 0.006)
        self.hit(
            b * self.bar + at * self.unit + offset,
            timbre,
            midi,
            span * self.unit,
            gain * volume,
            pan,
        )

    def render(self):
        p = self.piece
        bars = [[m.split() for m in row.split("|")] for row in p.melody.strip().splitlines()]
        bars = [bar for row in bars for bar in row]
        roots = list(map(int, p.chords.split()))
        assert len(roots) == len(p.form) and all(len(m) == p.grid for m in bars)
        for i, letter in enumerate(p.form):
            row = bars[ord(letter) - ord("A")]
            root = roots[i]
            n = p.grid
            middle = p.middle <= i < p.middle + (8 if self.id == "orchard" else 4)
            final = i == len(p.form) - 1
            part = 1.04 if middle else 0.97 if i < 4 else 1.0
            for t, num in enumerate(row):
                if num in (".", "-"):
                    continue
                dur = 1
                while t + dur < n and row[t + dur] == "-":
                    dur += 1
                self.lead(i, t, int(num), dur, part, middle)
            self.arrange(i, root, middle, final)
        # Short unequal early reflections make one shared wooden room. Circular
        # convolution carries the final instrument tails through the seam.
        x = self.mix.astype(np.float64)

        def ring_filter(raw, sos):
            extra = round(0.6 * SR)
            return signal.sosfilt(sos, np.concatenate((raw[-extra:], raw), axis=0), axis=0)[extra:]

        x = ring_filter(x, signal.butter(2, 40, fs=SR, btype="highpass", output="sos"))
        room = ring_filter(x, signal.butter(2, 4000, fs=SR, btype="lowpass", output="sos"))
        for delay, amp, flip in [
            (0.0187, 0.054, False),
            (0.033, 0.058, True),
            (0.056, 0.052, False),
            (0.077, 0.049, True),
            (0.112, 0.041, False),
            (0.167, 0.035, True),
            (0.229, 0.035, False),
            (0.313, 0.026, True),
            (0.409, 0.020, False),
            (0.548, 0.014, True),
            (0.721, 0.009, False),
        ]:
            x += amp * np.roll(room[:, ::-1] if flip else room, round(delay * SR), axis=0)
        return (0.79 * x / np.max(np.abs(x))).astype(np.float32)

    def lead(self, i, t, degree, span, vol, middle):
        id, p = self.id, self.piece
        voice = p.voice
        pan = -0.10
        level = 0.55
        gate = 0.87
        if id == "harbor":
            voice = p.partner if middle else p.voice
            if i % 4 == 3:
                voice = "nylon"
        elif id == "memory":
            gate = 0.96
            level = 0.45
        elif id == "tensor":
            pan = -0.32 if t < 6 else 0.28
            level = 0.69
        elif id == "orchard":
            voice = p.partner if middle or i % 8 in (2, 3) else p.voice
            gate = 0.78
            pan = 0.1 if voice == "oboe" else -0.18
        elif id == "board":
            gate = 0.91
        elif id == "storage":
            voice = p.partner if i in (9, 11, 13, 15) else p.voice
            pan = 0.19 if voice == "thumb" else -0.14
        elif id == "power":
            voice = p.partner if i in (6, 7, 14, 15) else p.voice
            gate = 0.95
        elif id == "thermal":
            gate = 0.93
            level = 0.69
        elif id == "network":
            voice = p.voice if i % 2 == 0 else p.partner
            pan = -0.31 if i % 2 == 0 else 0.34
            gate = 0.84
        elif id == "prism":
            gate = 0.96
            level = 0.46
        accent = 1.03 if t == 0 else 1 if t in (self.piece.grid // 2, 1) else 0.945
        self.note(i, t, voice, self.pitch(degree), span * gate, level * vol * accent, pan)

    def arrange(self, i, root, middle, final):
        id = self.id
        tonic = self.pitch(root)
        bass = tonic
        while bass > 48:
            bass -= 12

        def chord(k):
            voice = self.pitch(root + (0, 2, 4, 6, 8)[k]) - 12
            while voice < 46:
                voice += 12
            return voice

        def one(t, instr, k, span, gain, pan):
            self.note(i, t, instr, chord(k), span, gain, pan)

        def strum(t, instr, ks, length, vol, pan, gap=0.025):
            for j, k in enumerate(ks):
                one(
                    t + j * gap / self.unit, instr, k, length, vol * (1 - j * 0.06), pan + 0.035 * j
                )

        def low(t, k, length, gain=0.29, kind="bass"):
            note = bass + k
            self.note(i, t, kind, note, length, gain, -0.07)

        def pedal(t, span=0.75):
            self.note(i, t, "wood", 47 + (i % 2) * 4, span, 0.055, 0.30)

        def echo(t, k, level=0.13):
            one(t, "bell", k, 0.80, level, 0.32)

        if id == "harbor":
            low(0, 0, 2.2, 0.33, "pizz")
            if not final:
                low(3, 7, 1.55, 0.21, "pizz")
            for t, k in [(1, 1), (2, 2), (4, 1), (5, 2)]:
                if not final or t < 4:
                    one(t, "nylon", k, 0.85, 0.18, 0.30)
            if middle:
                strum(3, "nylon", [1, 2], 1.75, 0.095, -0.25)
            if i % 4 == 3 and not final:
                echo(4, 2, 0.11)
                echo(5, 4, 0.08)
            if i % 2 == 0:
                pedal(3)
        elif id == "memory":
            low(0, 0, 3.6, 0.32, "cello")
            if not final and i % 2 == 1:
                low(4, 7, 1.3, 0.20, "cello")
            one(2, "harp", 1, 1.95, 0.24, 0.29)
            if not final:
                one(4, "harp", 2, 1.5, 0.20, 0.32)
            if i % 2 == 0:
                self.note(i, 5, "glass", self.pitch(5) + 12, 1, 0.058, 0.37)
            if middle:
                one(3, "viola", 2, 2.6, 0.14, -0.25)
        elif id == "tensor":
            low(0, 0, 2.55, 0.34, "pizz")
            if not final:
                low(6, 7, 2.60, 0.26, "pizz")
            for t, k in [(1, 0), (4, 1), (7, 1), (9, 2)]:
                if not final or t < 6:
                    one(t, "finger", k, 0.84, 0.19, 0.34 if t < 5 else -0.28)
            if i % 2 == 0:
                pedal(6)
            if middle:
                one(2, "marimba", 1, 2.2, 0.19, 0.42)
                one(8, "marimba", 2, 1.6, 0.17, -0.41)
        elif id == "orchard":
            low(0, 0, 1.52, 0.27, "pizz")
            if i % 2 == 0:
                one(2, "mandola", 1, 1.25, 0.21, 0.27)
            elif not final:
                strum(2, "mandola", [1, 2], 1.55, 0.115, 0.28)
            if not final:
                self.note(i, 1, "wood", 77, 0.4, 0.047, -0.38)
                self.note(i, 3, "wood", 71, 0.4, 0.041, 0.37)
            if middle and i % 2 == 0:
                one(3, "mandola", 2, 0.78, 0.18, -0.38)
        elif id == "board":
            low(0, 0, 2.6, 0.31)
            if not final:
                low(4.6, 7, 1.9, 0.23)
            for t, ks in [(1.2, [0, 1]), (3.4, [1, 2]), (6.1, [0, 2])]:
                if not final or t < 4:
                    strum(t, "finger", ks, 1.45, 0.135, 0.25, gap=0.032)
            if middle:
                one(2, "tines", 3, 2.5, 0.15, 0.40)
            if i % 2 == 1 and not final:
                pedal(4)
        elif id == "storage":
            low(0, 0, 2.9, 0.31)
            if not final:
                low(3, 7, 2.0, 0.20)
            for t, k in [(0, 0), (2, 1), (3, 2), (5, 1)]:
                if not final or t < 4:
                    one(t, "thumb", k, 0.90, 0.17, 0.32)
            if i % 4 == 3 and not final:
                one(5, "felt", 2, 1.2, 0.18, -0.38)
            if middle:
                strum(3, "harp", [0, 1, 2], 1.8, 0.087, -0.17)
        elif id == "power":
            low(0, 0, 3.8, 0.30, "cello")
            if not final and i % 2 == 0:
                low(4, 7, 1.4, 0.17, "cello")
            strum(2, "nylon", [1, 2], 1.8, 0.155, 0.28)
            if not final:
                strum(4, "nylon", [0, 1], 1.45, 0.124, 0.28)
            if middle:
                one(0.07, "cello", 1, 4.25, 0.19, -0.30)
            if i in (3, 11, 15):
                one(5, "harp", 2, 1.2, 0.18, 0.38)
        elif id == "thermal":
            low(0, 0, 4.2, 0.22, "cello")
            if i % 2 == 1 and not final:
                low(5, 7, 1.8, 0.16, "pizz")
            for t, k in [(0, 0), (1.45, 1), (2.85, 2), (4.7, 1), (6.35, 2)]:
                if not final or t < 5:
                    one(t, "harp", k, 1.42, 0.29 if k != 2 else 0.24, 0.28)
            if middle:
                one(3, "viola", 1, 3.4, 0.13, -0.33)
        elif id == "network":
            low(0, 0, 1.8, 0.30, "pizz")
            if not final:
                low(4, 7, 2.45, 0.22, "pizz")
            one(2, "nylon", 1, 1.78, 0.20, 0.11)
            if not final:
                one(4.2, "nylon", 2, 2.18, 0.19, -0.14)
            if i % 4 == 3 and not final:
                one(5, "thumb", 3, 0.85, 0.14, -0.33)
                one(6, "thumb", 2, 0.72, 0.12, 0.41)
            if middle and i % 2 == 0:
                one(3, "thumb", 1, 1.2, 0.17, 0.34)
        elif id == "prism":
            low(0, 0, 5.2, 0.25, "cello")
            if not final:
                low(6, 7, 2.1, 0.16, "cello")
            for t, ks in [(0, [0]), (3, [1, 2]), (6, [0, 1])]:
                if not final or t < 6:
                    strum(t, "felt", ks, 2.8, 0.22, 0.31, 0.043)
            if middle or i in (5, 6, 13, 14):
                one(1, "viola", 1, 5.25, 0.21, -0.32)
            if i % 4 == 2:
                for t, k in [(6, 0), (7, 1), (8, 2)]:
                    one(t, "glass", k, 1.3, 0.078, 0.42)


def render_job(job):
    id, samples, directory, keep_wave = job
    piece = PIECES[id]
    band = Band(id, piece, samples)
    mix = band.render()
    wav = directory / f"score-{id}.wav"
    wavfile.write(wav, SR, mix)
    common = ["ffmpeg", "-hide_banner", "-nostdin", "-nostats", "-y", "-i", str(wav)]
    proc = subprocess.run(
        common + ["-af", "loudnorm=I=-20:TP=-3:LRA=10:print_format=json", "-f", "null", "-"],
        capture_output=True,
        check=True,
    )
    summary = json.loads("{" + proc.stderr.decode().rsplit("{", 1)[-1].split("}")[0] + "}")
    # Static gain preserves each performance's attacks, rests and phrase shape.
    gain = min(-20.0 - float(summary["input_i"]), -3.4 - float(summary["input_tp"]))
    out = directory / f"score-{id}.m4a"
    cmd = [
        "ffmpeg",
        "-nostdin",
        "-loglevel",
        "error",
        "-y",
        "-i",
        str(wav),
        "-map",
        "0:a:0",
        "-af",
        f"volume={gain:.4f}dB",
        "-c:a",
        "aac",
        "-b:a",
        "104k",
        "-ar",
        str(SR),
        "-movie_timescale",
        str(SR),
        "-movflags",
        "+faststart",
        "-metadata",
        f"title={piece.title}",
        "-metadata",
        "album=Lost Byte — Inside the Computer",
        "-metadata",
        f"comment=Original {id} chapter music; modeled instruments and, where scored, VSCO 2 Community Edition samples (CC0 1.0).",
        str(out),
    ]
    subprocess.run(cmd, check=True)
    diff = np.abs(np.diff(mix, axis=0))
    wrap = np.abs(mix[0] - mix[-1])
    if not keep_wave:
        wav.unlink()
    result = {
        "id": id,
        "title": piece.title,
        "duration": band.n / SR,
        "middle": band.bar * piece.middle,
        "gain_dB": round(gain, 3),
        "original_lufs": float(summary["input_i"]),
        "original_true_peak": float(summary["input_tp"]),
        "seam_delta_PCM": float(wrap.max()),
        "interior_delta99_PCM": float(np.quantile(diff, 0.99)),
        "bytes": out.stat().st_size,
    }
    print(json.dumps(result), flush=True)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="directory for finished AAC tracks")
    parser.add_argument("chapters", nargs="*", help="optional subset, e.g. harbor memory")
    parser.add_argument(
        "--samples",
        type=Path,
        required=True,
        help="directory prepared by fetch-score-samples.py (flute, harp, marimba, bowed and pizzicato cello)",
    )
    parser.add_argument("--jobs", type=int, default=2)
    parser.add_argument("--keep-wave", action="store_true", help="also keep unmastered float PCM")
    args = parser.parse_args()
    if not shutil.which("ffmpeg"):
        parser.error("FFmpeg is required")
    ids = args.chapters or list(PIECES)
    for id in ids:
        if id not in PIECES:
            parser.error(f"Unknown chapter {id}")
    args.directory.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(max_workers=args.jobs) as pool:
        list(
            pool.map(render_job, [(id, args.samples, args.directory, args.keep_wave) for id in ids])
        )


if __name__ == "__main__":
    main()
