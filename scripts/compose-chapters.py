#!/usr/bin/env python3
"""Render Lost Byte's original chapter pieces from the printed lead sheets below.

Fetch the pinned CC0 VSCO 2 CE recordings with fetch-score-samples.py <cache>.
Run compose-chapters.py <output> --samples <cache> with Python, NumPy, SciPy and
FFmpeg. --keep-wave retains mastered 44.1 kHz PCM for editors. --cues writes
sample-accurate loop lengths and rival entry positions without rendering audio.

Each named row has a chord followed by a bar of scale degrees. Dashes sustain,
dots leave a rest, and # or b inflects an individual pitch. Letters in the form
repeat a written bar; each group of four bars is a musical phrase.
"""
from __future__ import annotations
import argparse
import hashlib
import itertools
import json
import math
import re
import shutil
import subprocess
import warnings
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from dataclasses import dataclass
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 44100
TAU = 2 * math.pi
SCALES = {
    "major": (0, 2, 4, 5, 7, 9, 11),
    "minor": (0, 2, 3, 5, 7, 8, 10),
    "dorian": (0, 2, 3, 5, 7, 9, 10),
    "mixolydian": (0, 2, 4, 5, 7, 9, 10),
}
ROMAN = ("I", "II", "III", "IV", "V", "VI", "VII")


@dataclass(frozen=True)
class Piece:
    title: str
    tonic: int
    mode: str
    bpm: float
    beats: int
    grid: int
    middle: int
    voice: str
    partner: str
    hook: str
    form: tuple[int, ...]
    melody: tuple[tuple[str, ...], ...]
    chords: tuple[str, ...]

    @property
    def scale(self):
        return SCALES[self.mode]

    @property
    def bar(self):
        return self.beats * 60 / self.bpm

    @property
    def rival_end(self):
        return self.middle + (12 if len(self.form) == 40 else 8)

    def section(self, bar):
        return self.middle <= bar < self.rival_end


def song(title, tonic, mode, bpm, beats, grid, lead, companion, hook, form, notation, rival=12):
    lines = [s.strip().split(":") for s in notation.strip().splitlines() if s.strip()]
    order = tuple(ord(c) - 65 for c in form if c != " ")
    melody = tuple(tuple(m.split()) for chord, m in lines)
    assert len(melody) == max(order) + 1 and all(len(m) == grid for m in melody), title
    chords = tuple(lines[i][0].strip() for i in order)
    return Piece(
        title, tonic, mode, bpm, beats, grid, rival, lead, companion, hook, order, melody, chords
    )


PIECES = {
    "harbor": song(
        "The Ferry Whistle",
        62,
        "major",
        116,
        4,
        8,
        "nylon",
        "clarinet",
        "Three falling notes from a ferry whistle and a two-note run back up the gangway.",
        "ABAC ABDE FGHI JKJL MNOP ABQR",
        """
        I: 5 - 3 1 - . 2 3
        V: 5 - 6 5 2 - - .
        I: 3 2 1 - 1 - . .
        ii: 4 - 6 4 2 - 3 4
        V7: 5 - 2 . 7 - - .
        IV: 6 - - 8 6 5 4 -
        I6: 5 - 3 . 1 2 3 -
        ii7: 4 - - 6 9 - 6 4
        V7: 7 - 5 4 2 - . .
        I: 8 - 5 3 - . 5 6
        V: 9 - 7 5 2 - 5 7
        IV: 6 5 4 - 4 - 6 8
        vi: 8 - 6 3 - . 5 6
        ii: 9 - 6 4 2 - 4 6
        V: 7 - 9 7 5 - 2 5
        V7: 4 - 2 . 7 - - .
        V7: 2 - 4 2 7 - 5 7
        I: 8 - 5 3 1 - - .
        """,
    ),
    "memory": song(
        "Remember the Ripple",
        67,
        "major",
        108,
        3,
        6,
        "vibes",
        "flute",
        "A G held above the bass, a little B–A–G turn, then a longer answer on D.",
        "ABDC ABDE FGHI JKLI MNOP ADQR",
        """
        I: 1 - 3 2 1 5
        V: 2 - 5 - 2 .
        I: 3 2 1 - . .
        IV: 4 - 6 5 4 6
        V7: 5 - 4 2 7 .
        vi: 6 - 8 7 6 3
        I6: 5 - 3 2 1 -
        ii: 4 6 9 - 6 4
        V7: 7 - 5 2 - .
        I: 8 - 10 9 8 5
        V: 9 - 7 5 2 7
        IV: 6 8 6 5 4 -
        vi: 8 - 6 3 5 6
        ii: 9 - 6 4 2 6
        V: 7 9 7 5 2 5
        V7: 4 - 2 7 - .
        V7: 2 4 7 5 2 7
        I: 8 - 5 3 1 -
        """,
    ),
    "tensor": song(
        "Two Hands on the Loom",
        57,
        "minor",
        124,
        4,
        8,
        "marimba",
        "upright",
        "Two quick low As, an upward third and fifth, with a clipped stitch before the reply.",
        "ABAC GCDE FGHI JKLM JNOP ABQR",
        """
        i: 1 1 . 3 5 - 3 .
        iv: 4 - 6 5 4 - 2 .
        i: 3 2 1 . 1 - . .
        ii°: 2 2 . 4 6 - 4 .
        V7: 5 - #7 . 2 - 5 .
        VI: 6 - 8 6 3 . 5 6
        III: 7 - 5 3 - 5 7 .
        iv: 8 8 . 6 4 - 6 .
        V7: #7 - 9 . 5 - . .
        i: 8 8 . 5 10 - 8 .
        iv: 11 - 8 6 4 - 6 .
        V: 9 #7 5 . 5 - 2 .
        VI: 10 10 . 8 6 - 3 .
        iv: 8 6 . 4 6 - 8 .
        ii°: 9 9 . 6 4 - 2 .
        V7: #7 9 . 5 #7 - 9 .
        V7: 5 . #7 9 5 - #7 .
        i: 8 - 5 3 1 - - .
        """,
    ),
    "orchard": song(
        "Tick, Tock, Take Off",
        65,
        "major",
        112,
        2,
        4,
        "mandola",
        "oboe",
        "A three-note windup leaves a little space where the second clock hand answers.",
        "ABCD ABCE FGHI FGHJ KLMN OPQR OPQS TUVW ABCE ABXY",
        """
        I: 3 5 3 .
        V: 2 - 7 .
        IV: 4 6 5 4
        V7: 2 - 7 2
        I: 3 2 1 -
        vi: 6 8 6 .
        iii: 5 - 3 .
        ii: 4 6 4 2
        V: 5 - 7 .
        I: 3 - 1 .
        IV: 6 - 8 6
        I6: 5 - 3 .
        ii7: 4 . 6 9
        V7: 7 5 2 .
        I: 8 10 8 .
        V: 9 - 7 .
        IV: 6 8 6 4
        V7: 7 - 5 7
        I: 8 5 3 -
        vi: 8 - 6 3
        ii: 9 6 4 .
        V: 7 - 5 2
        V7: 4 2 7 .
        V7: 2 4 7 5
        I: 8 - 3 1
        """,
        rival=20,
    ),
    "board": song(
        "A Path Made of Copper",
        64,
        "major",
        108,
        4,
        8,
        "upright",
        "finger",
        "A warm G-sharp leans down to E; the B after the rest keeps pointing up the path.",
        "ABDC ABEI FGHE JKML GNOP ADQR",
        """
        I: 3 - 2 . 1 - 5 -
        IV: 6 - 4 3 1 - . .
        I: 3 - 2 1 1 - . .
        ii7: 4 - 2 . 6 - 4 2
        V7: 2 - 4 2 7 - . .
        vi: 6 - 8 6 3 - 5 6
        IV: 8 - 6 . 4 - 3 4
        V7/V: 2 - #4 6 9 - 6 #4
        V: 7 - 5 . 2 - 5 7
        I: 10 - 9 . 8 - 5 8
        IV: 11 - 8 6 4 - 6 8
        V7: 9 - 7 5 4 - 2 .
        vi: 8 - 6 . 3 - 5 6
        ii: 9 - 6 4 2 - 4 6
        IV: 8 - 6 . 4 - 6 8
        V7: 7 9 7 5 2 - 4 2
        V7: 2 - 4 . 7 - 5 7
        I: 8 - 5 3 1 - - .
        """,
    ),
    # D-minor's falling sixth (upper tonic to minor third) gives the disk waltz its sigh.
    # The sharp seventh deliberately appears ONLY above A7. V7 in bar 12 opens the rival.
    "storage": song(
        "The Keeping Room",
        62,
        "minor",
        112,
        3,
        6,
        "nylon",
        "cello",
        "A turning six-beat waltz. The held upper D drops to F, then takes the stairs back up.",
        "ABCD ABEF GHIJ KLMN GHOJ ABPQ",
        """
        i: 8 - - 3 4 5
        VI: 6 - 5 4 3 -
        iv: 4 - - 6 5 4
        V7: 2 - #7 - 5 -
        III: 5 - 8 7 5 3
        i: 1 - - - . .
        iv: 4 . 6 8 6 -
        i: 5 - 3 2 1 -
        VI: 6 - 8 9 10 -
        V7: 9 - - #7 5 .
        i: 8 8 . 5 3 -
        VII: 7 - 9 - 7 6
        VI: 6 6 . 8 10 -
        V7: 9 - #7 - 5 .
        iv: 4 - 6 5 4 2
        V7: 5 - 2 - #7 -
        i: 8 - - 5 1 -
        """,
    ),
    # 3+3+2 riff sits across ordinary 4/4. The F-natural chord, rather than F#,
    # is its characteristic colour. In the answer, the bass and attack can trade.
    "power": song(
        "Copper Soles",
        55,
        "mixolydian",
        118,
        4,
        8,
        "mandola",
        "pizz",
        "A three-three-two copper-strut riff: low G, a snapped D, then F and upper G.",
        "ABCD ABED FGHI JKLM FGNO ABPQ",
        """
        I: 1 - . 5 - . 7 8
        VII: 7 - . 4 - 3 2 .
        IV: 4 - . 6 - . 8 9
        I: 8 - 5 . 3 - 1 .
        v: 5 - 9 10 9 - 5 .
        IV: . 6 8 - 6 . 4 -
        I: 5 . 3 1 - . 2 3
        VII: 7 . 9 11 - 9 7 -
        v: 9 - . 5 7 . 5 .
        I: 8 5 . 3 - 5 7 8
        VII: 11 9 . 7 - 4 7 9
        IV: 11 8 . 6 - 8 9 11
        I: 10 - 8 . 5 - 3 .
        IV: . 8 11 - 9 8 6 -
        v: 9 - 7 . 5 . 2 -
        VII: 7 - . 4 - . 2 4
        I: 8 - 5 . 3 . 1 -
        """,
    ),
    # Two broad beats each bar; short pickups belong to the preceding beat.
    # The flute gets a full breath at each fourth measure. Its answer changes register.
    "thermal": song(
        "Under the Fanblades",
        65,
        "major",
        90,
        2,
        6,
        "flute",
        "harp",
        "Two broad beats in 6/8, a sustained C followed by the soft A–G–F downstroke.",
        "ABCD EBCF GHIJ KLMN GHOJ ABPQ EBRJ STUV",
        """
        I: 5 - - 3 2 1
        IV: 4 - - 6 5 4
        ii: 2 3 4 6 - 4
        V: 5 - - - . .
        vi: 6 - - 8 7 6
        I: 1 - - - . .
        IV: 6 - 8 11 - 10
        I: 8 - - 5 3 2
        ii7: 4 - 6 9 - 8
        V7: 7 - 5 2 - .
        vi: 8 - 8 6 5 3
        IV: 6 - 8 11 10 8
        ii: 9 - 9 6 4 2
        V: 7 - 9 12 - .
        vi: 8 - 6 3 5 6
        V7: 9 - - 7 5 4
        I: 3 - 2 1 - .
        ii: 9 - - 6 4 2
        IV: 8 - 6 4 - 3
        ii: 4 - 6 9 - 8
        V7: 7 - 5 2 - 7
        I: 8 - - - . .
        """,
    ),
    # Compact ping and long held reply. Bar 11 asks the first secondary dominant;
    # the rival responds two octaves above the bass, leaving a gap after each packet.
    "network": song(
        "Return Address",
        57,
        "major",
        128,
        4,
        8,
        "upright",
        "nylon",
        "Short E–E–C-sharp call, answered by a held B. The resting eighths are part of the tune.",
        "ABCD ABEF GHIJ KLMN GHOP ABCQ",
        """
        I: . 5 5 . 3 - 8 .
        ii7: 9 - - . 6 4 2 .
        IV: . 6 6 . 4 - 8 .
        V7: 7 - 5 . 2 - . .
        vi: . 3 6 . 8 7 6 .
        I: 5 - 3 . 1 - . .
        IV: 4 . 6 8 - . 6 .
        I6: 3 . 5 8 - . 5 .
        V7/V: 2 . #4 6 - 9 6 .
        V: 5 - 7 9 - - . .
        I: 8 . . 10 8 . 5 3
        vi: 6 . . 8 6 . 3 1
        ii: 9 . . 11 9 . 6 4
        V7: 9 7 5 . 2 - . .
        ii7: 2 . 6 4 9 - 8 6
        V7: 7 - - . 5 . 2 .
        I: 8 - 5 3 1 - . .
        """,
    ),
    # This is a little revolving music box, not a second minor waltz. The initial
    # arpeggio is repeated across the subdominant before the rising melody rings free.
    "prism": song(
        "Three Pieces of Light",
        60,
        "major",
        126,
        3,
        6,
        "harp",
        "marimba",
        "The opening broken-chord staircase C–E–G–C rings over beat three; three distinct high notes answer.",
        "ABCD EBFG HIJK LMNO HIPK ABQR EHJK STUV",
        """
        I: 1 3 5 8 - .
        IV: 4 6 8 11 - .
        ii7: 9 - 6 4 6 9
        V: 7 - - 5 - .
        vi: 6 8 10 8 - 6
        V7: 9 - 7 5 4 2
        I: 3 - 2 1 - .
        IV: 11 - 10 8 6 -
        vi: 10 - 8 6 3 -
        ii: 9 - 11 9 6 4
        V7: 7 - 9 12 - .
        I: 8 5 . 10 8 .
        IV6: 8 6 . 11 8 .
        ii: 9 6 . 11 9 .
        V7: 12 9 . 7 5 2
        IV: 6 8 11 13 11 8
        ii: 4 6 9 11 - 9
        I: 10 - 8 5 3 .
        IV: 11 - . 8 6 4
        ii: 9 - 6 4 2 .
        V7: 5 7 9 12 9 7
        I: 8 - - 3 1 -
        """,
    ),
}


@dataclass(frozen=True)
class Chord:
    root: int
    tones: tuple[int, ...]
    bass_pc: int


def parse_chord(piece, symbol):
    base, _, target = symbol.partition("/")
    m = re.fullmatch(r"([ivIV]+)(°?)(6|7)?", base)
    if not m:
        raise ValueError(f"Unsupported chord {symbol} in {piece.title}")
    name, dim, ext = m.groups()
    tonic = piece.tonic
    scale = piece.scale
    if target:
        tonic += scale[ROMAN.index(target.upper())]
        scale = SCALES["major"]
    root = (tonic + scale[ROMAN.index(name.upper())]) % 12
    third = 3 if dim or name.islower() else 4
    intervals = [0, third, 6 if dim else 7]
    if ext == "7":
        intervals.append(10)
    tones = tuple((root + n) % 12 for n in intervals)
    return Chord(root, tones, tones[1] if ext == "6" else root)


def nearest_pc(pc, target, low, high):
    return min((n for n in range(low, high + 1) if n % 12 == pc), key=lambda n: abs(n - target))


def harmony(piece):
    """Close, connected upper voices above an independent functional bass."""
    previous = (53, 58, 62)
    bass = 44
    allbars = []
    for s in piece.chords:
        ch = parse_chord(piece, s)
        # In seventh chords the third and seventh identify the function. Keep
        # both, and leave the fifth to the bass and optional arpeggio notes.
        shell = ch.tones if len(ch.tones) == 3 else (ch.tones[0], ch.tones[1], ch.tones[3])
        candidates = []
        for perm in itertools.permutations(shell):
            for low in range(48, 63):
                if low % 12 != perm[0]:
                    continue
                v = [low]
                for pc in perm[1:]:
                    v.append(v[-1] + (pc - v[-1]) % 12)
                if v[-1] - v[0] > 16 or v[-1] > 75:
                    continue
                move = sum(abs(a - b) for a, b in zip(v, previous))
                # Avoid repeated muddy roots and keep the lead clear above.
                cost = move + 0.44 * abs(v[1] - 59) + 0.22 * abs(v[-1] - 67)
                candidates.append((cost, tuple(v)))
        _, upper = min(candidates)
        bass = nearest_pc(ch.bass_pc, 0.40 * bass + 0.60 * 44, 35, 53)
        allbars.append((ch, bass, upper))
        previous = upper
    return allbars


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
    "upright": ("piano", (53, 69), 0.24),
    "clarinet": ("clarinet", (62, 74), 0.14),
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
        self.bar = piece.bar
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
                fine = {
                    "harp": (-0.015, -0.125),
                    "pizz": (-0.068, 0.075),
                    "cello": (-0.052, -0.024),
                }.get(family, (0, 0))
                layers.append((root + fine[0 if suffix == "low" else 1], y.astype(np.float32)))
            self.samples[family] = layers

        self.drums = {}
        for label, hz, life in [
            ("drum", 3500, 0.33),
            ("rim", 6500, 0.14),
            ("conga", 5500, 0.27),
            ("shaker", 8200, 0.16),
        ]:
            with warnings.catch_warnings():
                warnings.filterwarnings(
                    "ignore", message=r"Chunk \(non-data\).*", category=wavfile.WavFileWarning
                )
                sample_rate, y = wavfile.read(samples / f"{label}.wav")
            if sample_rate != SR:
                raise ValueError(f"Expected 44.1 kHz: {label}")
            y = y.astype(np.float32)
            y = y.mean(axis=1) if y.ndim == 2 else y
            y /= np.max(np.abs(y))
            first = max(0, np.flatnonzero(np.abs(y) > 0.013)[0] - round(0.001 * SR))
            y = y[first : first + round(life * SR)]
            y = signal.sosfilt(signal.butter(2, hz, fs=SR, output="sos"), y)
            fade = min(round(0.019 * SR), len(y))
            y[-fade:] *= np.linspace(1, 0, fade) ** 2
            self.drums[label] = y.astype(np.float32)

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
        variation = rng.normal(0, 0.008)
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
            a = 0.0025 if family in ("marimba", "harp", "pizz", "piano") else 0.013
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

    def melody_note(self, index, token):
        match = re.fullmatch(r"([#b]?)(-?\d+)", token)
        if not match:
            raise ValueError(f"Bad note in {self.id} bar {index+1}: {token}")
        acc, number = match.groups()
        octave, degree = divmod(int(number) - 1, 7)
        return (
            self.piece.tonic
            + 12 * octave
            + self.piece.scale[degree]
            + {"#": 1, "b": -1, "": 0}[acc]
        )

    def play(self, bar, beat, voice, midi, beats, gain, pan=0):
        sec = 60 / self.piece.bpm
        offset = 0 if beat == 0 else self.rng.uniform(-0.0034, 0.0034)
        self.hit(
            bar * self.bar + beat * sec + offset, voice, midi, max(0.045, beats * sec), gain, pan
        )

    def drum(self, bar, beat, name, gain, pan=0):
        y = self.drums[name]
        at = (bar * self.piece.beats + beat) * 60 / self.piece.bpm
        self.add(
            at + (0 if beat == 0 else self.rng.uniform(-0.002, 0.002)),
            y,
            gain * self.rng.uniform(0.94, 1.03),
            pan,
        )

    def lead(self, i, row):
        p = self.piece
        id = self.id
        rival = p.section(i)
        step = p.beats / p.grid
        voice = p.voice
        pan = -0.055
        responses = {
            "harbor": (1, 3),
            "memory": (1,),
            "tensor": (3,),
            "orchard": (1, 3),
            "board": (3,),
            "storage": (1,),
            "power": (),
            "thermal": (),
            "network": (1,),
            "prism": (1, 3),
        }
        # Timbre follows complete question/answer phrases, leaving a single
        # voice in the foreground even when the mechanism shifts on rival entry.
        if i % 4 in responses[id]:
            voice = p.partner
        if id == "storage" and voice == "cello" and i % 8 < 4:
            voice = "nylon"
        if rival and id == "harbor":
            voice = "clarinet" if i % 4 != 3 else "nylon"
        if rival and id == "tensor":
            voice = "marimba"
        if rival and id == "memory":
            voice = "flute" if i % 2 == 0 else "vibes"
        if rival and id == "network":
            voice = "upright" if i % 2 == 0 else "nylon"
        if id == "network":
            pan = -0.16 if voice == "upright" else 0.18
        if id == "prism":
            pan = -0.18 if voice == "harp" else 0.20
        if id == "tensor":
            pan = 0.16 if i % 2 else -0.18
        # Scale by the real instrument's response; plucked sample attacks should
        # carry as clearly as a sustained reed at a normal listening level.
        leads = {
            "nylon": 0.71,
            "clarinet": 0.77,
            "flute": 0.81,
            "vibes": 0.66,
            "marimba": 0.98,
            "upright": 0.81,
            "mandola": 0.78,
            "oboe": 0.66,
            "finger": 0.77,
            "cello": 0.83,
            "harp": 0.99,
            "pizz": 0.79,
        }
        gate = {
            "network": 0.68,
            "tensor": 0.74,
            "orchard": 0.78,
            "memory": 0.88,
            "harbor": 0.84,
            "board": 0.88,
            "storage": 0.91,
            "power": 0.66,
            "thermal": 0.96,
            "prism": 0.88,
        }[id]
        span_gain = 1.09 if rival else 1.0
        for j, token in enumerate(row):
            if token in (".", "-"):
                continue
            length = 1
            while j + length < len(row) and row[j + length] == "-":
                length += 1
            beat = j * step
            note = self.melody_note(i, token)
            # Compress some short notes into the next accent, let held/cadence
            # notes breathe. This is distinct from randomizing grid positions.
            attack = 1.06 if j == 0 else 1.025 if j * 2 == len(row) else 0.90
            if length >= 2:
                attack *= 1.055
            articulation = min(0.98, gate + 0.075) if length >= 2 else gate
            if j + length == len(row) and i % 4 == 3:
                articulation *= 0.89
            level = leads[voice] * span_gain * attack
            self.play(i, beat, voice, note, length * step * articulation, level, pan)
            # Soft sympathetic bodies support the synthetic string and tine leads.
            if voice in ("nylon", "mandola") and (j == 0 or length >= 2):
                self.play(
                    i,
                    beat + 0.008,
                    "harp" if voice == "nylon" else "upright",
                    note,
                    length * step * 0.78,
                    0.14 if voice == "nylon" else 0.115,
                    pan + 0.09,
                )
            if rival and (j == 0 or length >= 2 and j * 2 >= len(row)):
                second = {
                    "harbor": "nylon",
                    "memory": "harp",
                    "tensor": "upright",
                    "orchard": "clarinet",
                    "board": "tines",
                    "storage": "upright",
                    "power": "marimba",
                    "thermal": "harp",
                    "network": "marimba",
                    "prism": "upright",
                }[id]
                # The octave bloom is deliberately intermittent. Keep it away
                # from the inner third of the chord when the line starts low.
                second_note = note - 12 if note >= 73 else note
                self.play(i, beat + 0.013, second, second_note, length * step * 0.74, 0.19, 0.23)

    def accompaniment(self, i, song_harmony):
        p = self.piece
        id = self.id
        rival = p.section(i)
        final = i == len(p.form) - 1
        ch, bass, upper = song_harmony[i]
        nextch, nextbass, _ = song_harmony[(i + 1) % len(song_harmony)]
        part = 1.06 if rival else 0.87 if i % 8 == 7 else 0.94
        beats = p.beats

        def low(t, which=0, length=0.76, vol=0.45):
            if which == 0:
                note = bass
            else:
                note = nearest_pc(ch.tones[which], bass + 4, 36, 55)
            if final and t > beats * 0.5:
                return
            self.play(
                i,
                t,
                "pizz" if id not in ("board", "power", "storage") else "bass",
                note,
                length,
                vol * part,
                -0.09,
            )
            if t == 0 and (id in ("board", "power") or rival):
                self.play(
                    i,
                    t,
                    "bass" if id not in ("board", "power") else "pizz",
                    note,
                    min(length, 0.52),
                    0.135,
                    -0.02,
                )

        def chord(t, instr, d=0.46, vol=0.16, subset=(0, 1, 2)):
            if final and t >= beats * 0.75:
                return
            for j, index in enumerate(subset):
                self.play(
                    i,
                    t + 0.023 * j,
                    instr,
                    upper[index],
                    d - 0.013 * j,
                    vol * part * (1 - 0.05 * j),
                    0.20 + j * 0.036,
                )

        def arp(t, k, d=0.49, vol=0.25, voice="harp", shift=0):
            if final and t >= beats * 0.74:
                return
            self.play(i, t, voice, upper[k] + shift, d, vol * part, 0.28 if k == 2 else 0.18)

        def brush(t, name, vol, pan=0):
            if not final or t < beats * 0.50:
                self.drum(i, t, name, vol * part, pan)

        if id == "harbor":
            low(0, length=1.15)
            low(2, 2, 0.70, 0.35)
            chord(0.5, "finger", 0.57, 0.17)
            chord(1.65, "finger", 0.40, 0.13, (1, 2))
            chord(2.52, "finger", 0.56, 0.16)
            if i % 2 == 0:
                chord(3.5, "finger", 0.34, 0.13, (1, 2))
            brush(0, "drum", 0.24)
            brush(1, "rim", 0.13, 0.21)
            brush(3, "rim", 0.15, 0.19)
            for k in (0.52, 1.52, 2.52, 3.52):
                brush(k, "shaker", 0.057, 0.34)
            if rival:
                brush(2.75, "conga", 0.16, -0.24)
                brush(3.5, "conga", 0.12, -0.17)
        elif id == "memory":
            low(0, length=1.32, vol=0.43)
            chord(1, "harp", 0.60, 0.25)
            chord(2, "harp", 0.55, 0.20, (1, 2))
            if i % 2 == 0:
                arp(2.5, 2, 0.32, 0.14, "vibes", 12)
            brush(0, "drum", 0.16)
            brush(1.5, "shaker", 0.063, 0.27)
            brush(2.5, "shaker", 0.060, 0.25)
            if rival:
                low(2, 2, 0.61, 0.32)
                brush(2, "rim", 0.115, 0.19)
        elif id == "tensor":
            low(0, length=0.74)
            low(1.52, 2, 0.68, 0.35)
            low(3, 0, 0.59, 0.30)
            for t, k in ((0.50, 0), (1.5, 1), (2.5, 2), (3.52, 1)):
                arp(t, k, 0.40, 0.22, "finger")
            brush(0, "drum", 0.24)
            brush(2, "drum", 0.17)
            for t, v in ((0.75, 0.14), (1.5, 0.21), (2.75, 0.135), (3.5, 0.19)):
                brush(t, "conga", v, -0.23)
            if rival:
                brush(1, "rim", 0.18, 0.27)
                brush(3, "rim", 0.19, 0.24)
                chord(2, "upright", 0.46, 0.15, (0, 1))
        elif id == "orchard":
            low(0, length=0.70, vol=0.42)
            chord(1, "finger", 0.53, 0.20)
            brush(0, "drum", 0.15)
            brush(1, "rim", 0.13, 0.23)
            if i % 2 == 0:
                brush(1.5, "shaker", 0.078, -0.22)
            if rival:
                arp(0.52, 1, 0.33, 0.19, "marimba")
                arp(1.52, 2, 0.35, 0.19, "marimba")
                brush(0.75, "conga", 0.14, -0.2)
        elif id == "board":
            low(0, length=1.34, vol=0.46)
            low(2.47, 2, 0.73, 0.38)
            chord(0.52, "finger", 0.72, 0.15)
            chord(2.0, "tines", 0.82, 0.15)
            chord(3.50, "finger", 0.38, 0.14)
            brush(0, "drum", 0.235)
            brush(1.035, "rim", 0.165, 0.16)
            brush(3.035, "rim", 0.17, 0.14)
            if rival:
                brush(2.56, "drum", 0.17)
                chord(1.52, "upright", 0.40, 0.125, (1, 2))
        elif id == "storage":
            low(0, length=1.32, vol=0.43)
            chord(1, "upright", 0.66, 0.17)
            chord(2, "nylon", 0.52, 0.21)
            brush(0, "drum", 0.17)
            brush(1, "shaker", 0.061, 0.27)
            brush(2.5, "shaker", 0.067, 0.23)
            if rival:
                low(2, 2, 0.61, 0.34)
                brush(2, "rim", 0.12, 0.22)
        elif id == "power":
            for t, k, length, v in ((0, 0, 1.04, 0.49), (1.5, 2, 0.75, 0.38), (3, 0, 0.62, 0.41)):
                low(t, k, length, v)
            for t in (0.05, 1.55, 3.05):
                chord(t, "finger", 0.37, 0.14, (0, 1))
            brush(0, "drum", 0.28)
            brush(2, "drum", 0.18)
            brush(1.5, "conga", 0.21, -0.24)
            brush(3, "conga", 0.23, -0.20)
            brush(1, "rim", 0.11, 0.26)
            if rival:
                brush(3, "rim", 0.18, 0.25)
                arp(2.5, 2, 0.38, 0.19, "upright")
        elif id == "thermal":
            low(0, length=1.12, vol=0.37)
            for t, k in ((0, 0), (1 / 3, 1), (2 / 3, 2), (1, 1), (1 + 2 / 3, 2)):
                arp(t, k, 0.47, 0.25 if k != 2 else 0.22)
            brush(0, "drum", 0.16)
            brush(1, "shaker", 0.067, 0.21)
            if rival:
                low(1, 2, 0.65, 0.29)
                brush(1, "conga", 0.18, -0.22)
                brush(1 + 2 / 3, "shaker", 0.092, 0.21)
        elif id == "network":
            low(0, length=0.7)
            low(2, 2, 0.62, 0.39)
            chord(0.5, "finger", 0.32, 0.17, (1, 2))
            chord(1.5, "finger", 0.27, 0.17)
            chord(2.5, "finger", 0.33, 0.175, (1, 2))
            chord(3.5, "finger", 0.25, 0.14)
            brush(0, "drum", 0.21)
            brush(2, "drum", 0.17)
            brush(1, "rim", 0.14, -0.18)
            brush(3, "rim", 0.16, -0.18)
            if rival:
                brush(2.75, "conga", 0.19, 0.26)
                arp(3, 2, 0.4, 0.195, "marimba")
        else:
            low(0, length=1.04, vol=0.42)
            chord(1, "upright", 0.59, 0.17)
            chord(2, "upright", 0.60, 0.16, (0, 2))
            brush(0, "drum", 0.17)
            brush(2, "shaker", 0.077, -0.23)
            if rival:
                low(2, 2, 0.69, 0.31)
                brush(1.5, "conga", 0.12, -0.19)
                brush(2.5, "rim", 0.12, 0.24)
        # An occasional diatonic walking note connects the current bass to the
        # next chord's real inversion. It always resolves immediately on beat 1.
        if i % 4 == 3 and not final and id not in ("thermal", "prism", "memory"):
            options = [
                n
                for n in range(nextbass - 2, nextbass + 3)
                if n != nextbass and (n - p.tonic) % 12 in p.scale
            ]
            approach = min(options, key=lambda n: abs(n - bass) + 0.25 * abs(n - nextbass))
            self.play(i, beats - 0.49, "pizz", approach, 0.34, 0.23, -0.08)
        # The countervoice supplies literal contrary motion against the lead.
        # Its two long chord tones leave the gaps between the hook notes clear.
        if rival and i % 2 == 0:
            part_voice = {
                "harbor": "cello",
                "memory": "clarinet",
                "tensor": "pizz",
                "orchard": "clarinet",
                "board": "cello",
                "storage": "cello",
                "power": "pizz",
                "thermal": "cello",
                "network": "clarinet",
                "prism": "cello",
            }[id]
            self.play(i, 0.12, part_voice, upper[1], beats * 0.34, 0.16, -0.33)
            self.play(i, beats * 0.52, part_voice, upper[0], beats * 0.37, 0.17, -0.31)
        if final:
            # A quiet complete tonic voicing decays in time before the next downbeat.
            chord(
                0.025,
                "harp" if id in ("thermal", "memory", "prism") else "upright",
                max(0.72, beats * 0.54),
                0.155,
            )

    def render(self):
        sheet = harmony(self.piece)
        for bar, letter in enumerate(self.piece.form):
            self.lead(bar, self.piece.melody[letter])
            self.accompaniment(bar, sheet)
        x = self.mix.astype(np.float64)

        def filter_ring(data, sos):
            extra = round(0.65 * SR)
            return signal.sosfilt(sos, np.concatenate([data[-extra:], data]), axis=0)[extra:]

        x = filter_ring(x, signal.butter(2, 38, fs=SR, btype="highpass", output="sos"))
        room = filter_ring(x, signal.butter(2, 3600, fs=SR, btype="lowpass", output="sos"))
        for lag, vol in [
            (0.022, 0.060),
            (0.041, 0.052),
            (0.075, 0.050),
            (0.115, 0.040),
            (0.179, 0.033),
            (0.247, 0.023),
            (0.358, 0.019),
            (0.513, 0.013),
        ]:
            x += vol * np.roll(
                room[:, ::-1] if int(lag * 1000) % 2 else room, round(lag * SR), axis=0
            )
        return (0.78 * x / np.max(np.abs(x))).astype(np.float32)


def cue_sheet(ids):
    rows = {}
    for id in ids:
        p = PIECES[id]
        row = {
            "title": p.title,
            "key": p.tonic,
            "mode": p.mode,
            "bpm": p.bpm,
            "beatsPerBar": p.beats,
            "subdivisions": p.grid,
            "bars": len(p.form),
            "rivalBar": p.middle,
            "sampleRate": SR,
            "rivalSample": round(p.middle * p.bar * SR),
            "loopSamples": round(len(p.form) * p.bar * SR),
        }
        row["rivalSeconds"] = row["rivalSample"] / SR
        row["duration"] = row["loopSamples"] / SR
        rows[id] = row
    return rows


def render_job(job):
    id, samples, outdir, keep = job
    p = PIECES[id]
    band = Band(id, p, samples)
    mix = band.render()
    wav = outdir / f"score-{id}.wav"
    wavfile.write(wav, SR, mix)

    def meter(path):
        result = subprocess.run(
            [
                "ffmpeg",
                "-hide_banner",
                "-nostdin",
                "-nostats",
                "-i",
                str(path),
                "-af",
                "loudnorm=I=-19:TP=-3:LRA=10:print_format=json",
                "-f",
                "null",
                "-",
            ],
            capture_output=True,
            check=True,
        )
        return json.loads("{" + result.stderr.decode().rsplit("{", 1)[-1].split("}")[0] + "}")

    measurement = meter(wav)
    gain = min(-19.0 - float(measurement["input_i"]), -3.5 - float(measurement["input_tp"]))
    mix *= 10 ** (gain / 20)
    # The new ensemble enters together at the rival downbeat. An additional
    # small written crescendo makes that arrival legible on a phone speaker.
    begin = round(p.middle * p.bar * SR)
    end = round(p.rival_end * p.bar * SR)
    bars = np.arange(end - begin) / (SR * p.bar)
    rise = np.minimum(1.0, bars / 0.09)
    release = np.minimum(1.0, (p.rival_end - p.middle - bars) / 0.32)
    emphasis = 1.35 if id in ("harbor", "memory", "prism") else 0.78
    mix[begin:end] *= np.power(10.0, emphasis * np.minimum(rise, release) / 20)[:, None]
    # A ringing harp/cello can cross the last downbeat away from zero. Center
    # that fraction of a cycle smoothly to keep AAC encoder priming inaudible.
    if max(np.max(np.abs(mix[0])), np.max(np.abs(mix[-1]))) > 0.008:
        length = round(0.0045 * SR)
        edge = (0.5 + 0.5 * np.cos(np.linspace(0, math.pi, length)))[:, None]
        mix[:length] -= edge * mix[0].copy()
        mix[-length:] -= edge[::-1] * mix[-1].copy()
    wavfile.write(wav, SR, mix)
    out = outdir / f"score-{id}.m4a"
    subprocess.run(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-nostdin",
            "-y",
            "-i",
            str(wav),
            "-map",
            "0:a:0",
            "-c:a",
            "aac",
            "-b:a",
            "112k",
            "-ar",
            str(SR),
            "-movie_timescale",
            str(SR),
            "-movflags",
            "+faststart",
            "-metadata",
            f"title={p.title}",
            "-metadata",
            "album=Lost Byte — Inside the Computer",
            "-metadata",
            "comment=Original chapter composition, recorded and modeled instruments. VSCO 2 Community Edition acoustic samples, CC0 1.0.",
            str(out),
        ],
        check=True,
    )
    if not keep:
        wav.unlink()
    print(f"{id:8} {band.n/SR:7.3f}s  rival {p.middle*p.bar:6.3f}s  {p.title}", flush=True)
    return id


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, nargs="?", help="directory for finished AAC tracks")
    parser.add_argument("chapters", nargs="*", help="optional subset, e.g. harbor memory")
    parser.add_argument("--cues", type=Path, help="write authoritative chapter metadata to JSON")
    parser.add_argument("--samples", type=Path, help="directory prepared by fetch-score-samples.py")
    parser.add_argument("--jobs", type=int, default=2)
    parser.add_argument("--keep-wave", action="store_true", help="retain the mastered PCM WAVs")
    args = parser.parse_args()
    ids = args.chapters or list(PIECES)
    for id in ids:
        if id not in PIECES:
            parser.error(f"Unknown chapter {id}")
    if args.cues:
        args.cues.write_text(json.dumps(cue_sheet(ids), indent=2) + "\n")
    if args.directory is None:
        if args.cues:
            return
        parser.error("pass an output directory or --cues <file>")
    if not args.samples or not shutil.which("ffmpeg"):
        parser.error("rendering requires --samples and FFmpeg")
    args.directory.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(max_workers=args.jobs) as pool:
        list(
            pool.map(render_job, [(id, args.samples, args.directory, args.keep_wave) for id in ids])
        )


if __name__ == "__main__":
    main()
