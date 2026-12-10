"""Fetch pinned CC0 instrument recordings for the optional chapter-score renderer."""

import argparse
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import quote
from urllib.request import urlopen


# Versilian Studios Chamber Orchestra 2 Community Edition, CC0 1.0 Universal.
# The game itself plays rendered chapter scores and never fetches these samples.
SOURCE = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/440300901dfe9275fd84e0b7763af1f8443ae62e/"
SAMPLES = (
    ("flute-low.wav", "Woodwinds/Flute/susNV/LDFlute_susNV_C3_v1_1.wav",
     "4f221909317e257e4d0bc49f10479643c80cb213a0486455c1bdc1d6ed13a450"),
    ("flute-high.wav", "Woodwinds/Flute/susNV/LDFlute_susNV_C4_v1_1.wav",
     "105a6dbced98de7ae04a317bdd3ba1a5c6b90dc94034439b68cce6635e2781df"),
    ("marimba-low.wav", "Percussion/Marimba/Marimba_hit_Outrigger_F3_loud_01.wav",
     "379e749add43b12959fae06cc272f1871899cc05460faf41ead77b93e5d01843"),
    ("marimba-high.wav", "Percussion/Marimba/Marimba_hit_Outrigger_C4_loud_01.wav",
     "4af539d47a452d7fad26e171b1c8adcca272cee97191f040d192680462c880b8"),
    ("harp-low.wav", "Strings/Harp/KSHarp_C3_mf.wav",
     "e5d232771704e140959819de8cf2a3e0ba49d021ca77354c42664ce4fce6d9f3"),
    ("harp-high.wav", "Strings/Harp/KSHarp_D4_mf.wav",
     "ebfde8aab4411019e37e3426f4dd88d6a52a38c2d0261d7f10ec63d8ff584dc7"),
    ("cello-low.wav", "Strings/Cello Section/susvib/susvib_G1_v1_1.wav",
     "9e5d24e8e28d6c7f650f9bb2b33d43c13e341a8bd33124c64e23881378b181ba"),
    ("cello-high.wav", "Strings/Cello Section/susvib/susvib_C3_v1_1.wav",
     "a614ee7ca821b44660236e47b89620cf914ec6ad27a99bc0d9764f47dbe512e1"),
    ("pizz-low.wav", "Strings/Cello Section/pizzT/pizzT_G1_v1_RR1.wav",
     "4bfeddd80e7dd07d71f627d16b7458231c6b14118b8b8b3fe039ba8b73d88236"),
    ("pizz-high.wav", "Strings/Cello Section/pizzT/pizzT_C3_v1_RR1.wav",
     "63353870ad00cebe9882b96abcceae12480d37b78b62ded6228fb638871e8a81"),
)


def fetch_samples(directory):
    directory.mkdir(parents=True, exist_ok=True)
    for filename, source_path, digest in SAMPLES:
        target = directory / filename
        if target.is_file() and sha256(target.read_bytes()).hexdigest() == digest:
            continue
        with urlopen(SOURCE + quote(source_path), timeout=45) as response:
            recording = response.read()
        if sha256(recording).hexdigest() != digest:
            raise ValueError(f"Checksum mismatch for {source_path}")
        with NamedTemporaryFile(dir=directory, delete=False) as temp:
            temp.write(recording)
        Path(temp.name).replace(target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Local sample cache for the renderer")
    fetch_samples(parser.parse_args().directory)
