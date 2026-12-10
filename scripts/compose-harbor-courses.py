#!/usr/bin/env python3
"""Render the six original Switchtide Harbor route and district cues.

The route melodies use modeled instruments and Versilian Studios' CC0 VSCO 2
Community Edition recordings. Use the pinned inputs to reproduce the original mix.
Use Python with NumPy/SciPy and FFmpeg on PATH. Fetch the pinned WAVs with
fetch-score-samples.py <cache>, then run compose-harbor-courses.py <out> --samples <cache>.
Without course IDs it writes all six score-{course}.m4a files.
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
    "train": Piece(
        "Rail Runner", 62, MAJOR, 259, 6, 6, 8,
        """
3 3 . 5 8 5 | 6 . 4 6 - 4 | 3 3 5 8 9 8 | 7 - 5 2 . 5
6 . 8 10 9 8 | 8 6 . 4 6 - | 9 7 5 . 2 7 | 8 - . 5 3 2
""",
        "1 4 1 5 1 4 5 1 6 4 6 4 5 1 5 1",
        "ABCDABGHEFEFGHGH", "mandola", "marimba",
    ),
    "ship": Piece(
        "Sidewheel Swing", 65, MIXOLYDIAN, 216, 6, 6, 8,
        """
5 - 3 . 5 6 | 8 . 6 4 - 3 | 5 - 3 . 7 8 | 7 5 . 2 5 -
6 . 8 10 9 8 | 8 6 . 4 6 - | 9 7 5 . 2 7 | 8 - . 5 3 2
""",
        "1 4 1 5 1 4 5 1 6 4 6 4 5 1 5 1",
        "ABCDABGHEFEFGHGH", "reed", "nylon",
    ),
    "packet": Piece(
        "Dispatch Dash", 60, DORIAN, 248, 6, 6, 8,
        """
1 . 3 5 4 3 | 4 6 . 8 - 6 | 1 . 3 5 8 6 | 5 2 . 7 - 5
6 . 8 10 9 8 | 8 6 . 4 6 - | 9 7 5 . 2 7 | 8 - . 5 3 2
""",
        "1 4 1 5 1 4 5 1 6 4 6 4 5 1 5 1",
        "ABCDABGHEFEFGHGH", "marimba", "mutedhorn",
    ),
    "signal": Piece(
        "Bus Stop Bounce", 67, MAJOR, 232, 6, 6, 8,
        """
. 3 5 . 8 5 | 6 - 4 . 6 4 | . 3 5 . 9 8 | 7 - 5 2 . 5
6 . 8 10 9 8 | 8 6 . 4 6 - | 9 7 5 . 2 7 | 8 - . 5 3 2
""",
        "1 4 1 5 1 4 5 1 6 4 6 4 5 1 5 1",
        "ABCDABGHEFEFGHGH", "tines", "finger",
    ),
    "induction": Piece(
        "Coil and Kick", 57, DORIAN, 242, 6, 6, 8,
        """
1 - 3 5 . 3 | 4 6 8 . 6 4 | 1 - 3 5 . 8 | 7 5 . 2 5 -
6 . 8 10 9 8 | 8 6 . 4 6 - | 9 7 5 . 2 7 | 8 - . 5 3 2
""",
        "1 4 1 5 1 4 5 1 6 4 6 4 5 1 5 1",
        "ABCDABGHEFEFGHGH", "mutedhorn", "mandola",
    ),
    "reflection": Piece(
        "Mirror Steps", 64, LYDIAN, 223, 6, 6, 8,
        """
3 5 8 . 5 3 | 4 . 6 8 - 6 | 3 5 9 . 8 5 | 7 5 . 2 7 5
6 . 8 10 9 8 | 8 6 . 4 6 - | 9 7 5 . 2 7 | 8 - . 5 3 2
""",
        "1 4 1 5 1 4 5 1 6 4 6 4 5 1 5 1",
        "ABCDABGHEFEFGHGH", "glass", "flute",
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


# Kick, backbeat and anticipatory bass on each piece's written grid.
GROOVES = {
    "train": ((0, 2, 4), (3,), (1.5, 5)),
    "ship": ((0, 4), (3,), (2, 5.5)),
    "packet": ((0, 2), (3, 5), (1, 4.5)),
    "signal": ((0, 4), (2, 5), (1.5, 4)),
    "induction": ((0, 3, 5), (4,), (2, 4.5)),
    "reflection": ((0,), (3,), (2.5, 5)),

}
DRUM_FILTERS = {name: signal.butter(2, limits, fs=SR, btype="bandpass", output="sos")
                for name, limits in [("snare", [850, 6500]), ("hat", [5800, 13200])]}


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
            middle = p.middle <= i < p.middle + 8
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
            self.groove(i, root, middle, final)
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
        p = self.piece
        voice = "nylon" if i % 4 == 3 else (p.partner if middle else p.voice)
        accent = 1.03 if t == 0 else 1 if t in (self.piece.grid // 2, 1) else 0.945
        self.note(i, t, voice, self.pitch(degree), span * 0.87, 0.55 * vol * accent, -0.10)

    def groove(self, bar, root, middle, final):
        # Subdivisions follow each signature. Compound and odd meters keep their
        # own accent groups instead of imposing a four-square backbeat.
        kick, snare, off = GROOVES[self.id]
        count = self.piece.grid
        for pos in range(count):
            open_hat = middle and pos == count - 1 and bar % 2 == 0
            if final and pos >= count - 2:
                continue
            self.drum(bar, pos, "open" if open_hat else "hat",
                      (0.085 if pos % 2 else 0.054) * (1.16 if middle else 1))
            if pos in kick:
                self.drum(bar, pos, "kick", 0.37 if pos == 0 else 0.29)
            if pos in snare:
                self.drum(bar, pos, "snare", 0.24 if middle else 0.19)
        bass = self.pitch(root)
        while bass > 48:
            bass -= 12
        for j, pos in enumerate(off):
            if not final:
                self.note(bar, pos, "bass", bass + (12 if j % 2 == 0 else 7),
                          0.72, 0.23 if middle else 0.17, -0.05)
        if bar % 4 == 3 and not final:
            for pos, gain in [(count-1, 0.08), (count-0.5, 0.13)]:
                self.drum(bar, pos, "snare", gain)
        if middle and bar % 4 == 0:
            self.drum(bar, 0, "open", 0.16)

    def drum(self, bar, pos, kind, gain):
        length = {"kick": 0.22, "snare": 0.14, "hat": 0.057, "open": 0.21}[kind]
        t = np.arange(round(length * SR)) / SR
        if kind == "kick":
            phase = TAU * (55*t + 105*0.023*(1-np.exp(-t/0.023)))
            wave = np.sin(phase)*np.exp(-t/0.064)
        else:
            snare = kind == "snare"
            noise = signal.sosfilt(DRUM_FILTERS["snare" if snare else "hat"],
                                   self.rng.normal(size=len(t)))
            decay = 0.044 if snare else 0.057 if kind == "open" else 0.013
            wave = noise*np.exp(-t/decay)
            if snare:
                wave += 0.57*np.sin(TAU*184*t)*np.exp(-t/0.028)
        wave *= np.minimum(t/0.002, 1)*np.minimum((length-t)/0.01, 1)
        self.add(bar*self.bar + pos*self.unit, wave, gain,
                 0.27 if kind in ("hat", "open") else -0.09 if kind == "snare" else 0)

    def arrange(self, i, root, middle, final):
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
    parser.add_argument("courses", nargs="*", help="optional subset, e.g. train reflection")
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
    ids = args.courses or list(PIECES)
    for id in ids:
        if id not in PIECES:
            parser.error(f"Unknown course {id}")
    args.directory.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(max_workers=args.jobs) as pool:
        list(
            pool.map(render_job, [(id, args.samples, args.directory, args.keep_wave) for id in ids])
        )


if __name__ == "__main__":
    main()
